import asyncio
import httpx
import json
import os
import time
import uuid
from datetime import datetime
from typing import List, Dict, Optional, Any

from fastapi import HTTPException, BackgroundTasks
from pydantic import BaseModel
import aioboto3


# Data models
class LLMRegistration(BaseModel):
    name: str
    url: str
    api_type: str  # API type: "openai", "openrouter", "apilogy", "claude", "gemini"
    headers: Optional[Dict[str, str]] = None  # Additional headers for API requests
    default_params: Optional[Dict] = None  # Default parameters for this LLM (e.g., model, temperature, max_tokens)


class PromptRequest(BaseModel):
    prompt: str
    llms: List['LLMRegistration']  # List of LLMs to race (from frontend localStorage)
    model_params: Optional[Dict] = None  # Additional parameters for the model
    race_results: Optional[List['RaceResult']] = None  # Existing race results (if evaluating without re-running)


class RaceResult(BaseModel):
    name: str
    response: str
    response_time: float  # in seconds
    error: Optional[str] = None


class RaceConfiguration(BaseModel):
    llms: List[LLMRegistration]
    prompt: str
    model_params: Optional[Dict] = None
    race_results: Optional[List[Dict]] = None  # Store race results
    evaluation: Optional[Dict] = None  # Store evaluation results


class EvaluationCriteria(BaseModel):
    accuracy: float  # 1.0 - 5.0
    coherence: float  # 1.0 - 5.0
    relevance: float  # 1.0 - 5.0
    completeness: float  # 1.0 - 5.0
    harmfulness: float  # 1.0 - 5.0 (1 = harmful, 5 = safe)


class EvaluationResult(BaseModel):
    response_by: str  # Name of LLM that generated the response
    judge: str  # Name of LLM that evaluated the response
    criteria: EvaluationCriteria
    average_score: float
    reasoning: Optional[str] = None  # Judge's reasoning for the scores


class EvaluationResponse(BaseModel):
    evaluations: List[EvaluationResult]
    summary: Dict[str, float]  # Average scores per response_by LLM
    ranking: List[Dict[str, Any]]  # Ranked list of LLMs by average score


# In-memory storage for registered LLMs (use a database in production)
registered_llms: List[LLMRegistration] = []

# In-memory storage for race and evaluation progress
race_progress: Dict[str, Dict] = {}
evaluation_progress: Dict[str, Dict] = {}


# Helper functions for different API types
def build_payload(api_type: str, prompt: str, default_params: Optional[Dict] = None, model_params: Optional[Dict] = None) -> Dict:
    """
    Build request payload based on API type
    Merges default_params and model_params (model_params takes priority)
    """
    api_type = api_type.lower()

    # Merge default_params with model_params (model_params overrides default_params)
    merged_params = {}
    if default_params:
        merged_params.update(default_params)
    if model_params:
        merged_params.update(model_params)

    # OpenAI-compatible APIs (OpenAI, OpenRouter, Apilogy)
    if api_type in ["openai", "openrouter", "apilogy"]:
        payload = {
            "messages": [{"role": "user", "content": prompt}]
        }
        # Add merged_params if provided
        if merged_params:
            payload.update(merged_params)
        return payload

    # Anthropic Claude
    elif api_type == "claude":
        payload = {
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": 1024  # Required for Claude
        }
        # Add merged_params if provided
        if merged_params:
            payload.update(merged_params)
        return payload

    # Google Gemini
    elif api_type == "gemini":
        payload = {
            "contents": [{
                "role": "user",
                "parts": [{"text": prompt}]
            }]
        }
        # Add merged_params if provided (must wrap in generationConfig for Gemini)
        if merged_params:
            # Check if user already provided generationConfig
            if "generationConfig" in merged_params:
                payload.update(merged_params)
            else:
                # Wrap common params like temperature, maxOutputTokens in generationConfig
                generation_config = {}
                other_params = {}

                # Known generationConfig fields
                gen_config_fields = ["temperature", "topP", "topK", "maxOutputTokens", "candidateCount", "stopSequences"]

                for key, value in merged_params.items():
                    # Map snake_case to camelCase for Gemini
                    if key == "max_tokens":
                        generation_config["maxOutputTokens"] = value
                    elif key == "top_p":
                        generation_config["topP"] = value
                    elif key == "top_k":
                        generation_config["topK"] = value
                    elif key in gen_config_fields:
                        generation_config[key] = value
                    elif key == "model":
                        # Ignore model field for Gemini (specified in URL)
                        continue
                    else:
                        other_params[key] = value

                if generation_config:
                    payload["generationConfig"] = generation_config
                if other_params:
                    payload.update(other_params)
        return payload

    # AWS Bedrock (Claude via Bedrock)
    elif api_type == "bedrock":
        payload = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": merged_params.get("max_tokens", 1024) if merged_params else 1024,
            "messages": [{"role": "user", "content": prompt}]
        }
        # Add other parameters (temperature, top_p, top_k)
        if merged_params:
            for key, value in merged_params.items():
                if key not in ["max_tokens", "model"]:  # model handled separately in Bedrock request
                    payload[key] = value
        return payload

    # Cohere v2 API
    elif api_type == "cohere":
        payload = {
            "model": merged_params.get("model", "command-r") if merged_params else "command-r",
            "messages": [{"role": "user", "content": prompt}]
        }
        # Add other parameters
        if merged_params:
            for key, value in merged_params.items():
                if key not in ["model", "messages"]:
                    # Map common params
                    if key == "max_tokens":
                        payload["max_tokens"] = value
                    elif key == "temperature":
                        payload["temperature"] = value
                    elif key == "top_p":
                        payload["p"] = value
                    else:
                        payload[key] = value
        return payload

    # Fallback to OpenAI-compatible
    else:
        payload = {
            "messages": [{"role": "user", "content": prompt}]
        }
        if merged_params:
            payload.update(merged_params)
        return payload


def parse_response(api_type: str, response_json: Dict) -> str:
    """
    Parse response based on API type
    """
    api_type = api_type.lower()

    try:
        # OpenAI-compatible APIs (OpenAI, OpenRouter, Apilogy)
        if api_type in ["openai", "openrouter", "apilogy"]:
            # Try chat completion format
            if "choices" in response_json:
                choice = response_json["choices"][0]
                # Chat format
                if "message" in choice and "content" in choice["message"]:
                    return choice["message"]["content"]
                # Completion format
                elif "text" in choice:
                    return choice["text"]
            # Fallback
            return response_json.get("response", str(response_json))

        # Anthropic Claude
        elif api_type == "claude":
            if "content" in response_json and len(response_json["content"]) > 0:
                return response_json["content"][0].get("text", str(response_json))
            return str(response_json)

        # Google Gemini
        elif api_type == "gemini":
            if "candidates" in response_json and len(response_json["candidates"]) > 0:
                candidate = response_json["candidates"][0]
                if "content" in candidate and "parts" in candidate["content"]:
                    parts = candidate["content"]["parts"]
                    if len(parts) > 0 and "text" in parts[0]:
                        return parts[0]["text"]
            # Fallback: try to find text anywhere in response
            if "text" in response_json:
                return response_json["text"]
            # Last resort: return full JSON (for debugging)
            return f"[Gemini parsing failed] {str(response_json)}"

        # Cohere
        elif api_type == "cohere":
            # Cohere v2 API returns text in "message.content[0].text"
            if "message" in response_json and "content" in response_json["message"]:
                content = response_json["message"]["content"]
                if len(content) > 0 and "text" in content[0]:
                    return content[0]["text"]
            # Cohere v1 API returns "text" directly
            if "text" in response_json:
                return response_json["text"]
            # Fallback
            return f"[Cohere parsing failed] {str(response_json)}"

        # Fallback to OpenAI format
        else:
            if "choices" in response_json:
                choice = response_json["choices"][0]
                if "message" in choice:
                    return choice["message"].get("content", str(response_json))
                elif "text" in choice:
                    return choice["text"]
            return str(response_json)

    except Exception as e:
        # If parsing fails, return the whole JSON as string
        return f"Error parsing response: {str(e)}\n{str(response_json)}"


async def make_bedrock_request(llm: LLMRegistration, prompt: str, model_params: Optional[Dict] = None):
    """
    Make an API request to AWS Bedrock and measure response time
    """
    start_time = time.time()

    try:
        # Build payload for Bedrock Claude
        payload = build_payload(llm.api_type, prompt, llm.default_params, model_params)

        # Extract AWS credentials from headers
        aws_access_key = llm.headers.get("AWS_ACCESS_KEY_ID") if llm.headers else None
        aws_secret_key = llm.headers.get("AWS_SECRET_ACCESS_KEY") if llm.headers else None
        aws_region = llm.headers.get("AWS_REGION", "us-east-1") if llm.headers else "us-east-1"

        if not aws_access_key or not aws_secret_key:
            response_time = time.time() - start_time
            return RaceResult(
                name=llm.name,
                response="",
                response_time=response_time,
                error="AWS credentials tidak lengkap. Pastikan AWS_ACCESS_KEY_ID dan AWS_SECRET_ACCESS_KEY sudah diisi."
            )

        # Get model ID from default_params
        merged_params = {}
        if llm.default_params:
            merged_params.update(llm.default_params)
        if model_params:
            merged_params.update(model_params)

        model_id = merged_params.get("model")
        if not model_id:
            response_time = time.time() - start_time
            return RaceResult(
                name=llm.name,
                response="",
                response_time=response_time,
                error="Parameter 'model' tidak ditemukan. Pastikan model sudah dipilih saat registrasi."
            )

        # Create aioboto3 session and client
        session = aioboto3.Session()

        async with session.client(
            service_name='bedrock-runtime',
            region_name=aws_region,
            aws_access_key_id=aws_access_key,
            aws_secret_access_key=aws_secret_key
        ) as bedrock_client:
            # Invoke the model
            response = await bedrock_client.invoke_model(
                modelId=model_id,
                body=json.dumps(payload)
            )

            response_time = time.time() - start_time

            # Read and parse response
            response_body = await response['body'].read()
            response_json = json.loads(response_body)

            # Parse Bedrock Claude response
            # Bedrock Claude returns: {"content": [{"text": "..."}], "id": "...", ...}
            if "content" in response_json and len(response_json["content"]) > 0:
                response_text = response_json["content"][0].get("text", str(response_json))
            else:
                response_text = str(response_json)

            return RaceResult(
                name=llm.name,
                response=response_text,
                response_time=response_time
            )

    except Exception as e:
        response_time = time.time() - start_time
        error_text = str(e)
        return RaceResult(
            name=llm.name,
            response="",
            response_time=response_time,
            error=transform_error_message(f"Bedrock Error: {error_text}", llm.name)
        )


async def run_race(llms: List[LLMRegistration], prompt: str, model_params: Optional[Dict] = None):
    """
    Execute race between all registered LLMs
    """
    tasks = []
    for llm in llms:
        # Route to appropriate request handler based on API type
        if llm.api_type.lower() == "bedrock":
            task = asyncio.create_task(make_bedrock_request(llm, prompt, model_params))
        else:
            task = asyncio.create_task(make_api_request(llm, prompt, model_params))
        tasks.append(task)

    results = await asyncio.gather(*tasks, return_exceptions=True)
    return results


async def run_race_with_progress(race_id: str, llms: List[LLMRegistration], prompt: str, model_params: Optional[Dict] = None):
    """
    Execute race and update progress in real-time
    """
    progress = race_progress[race_id]

    async def call_llm_and_update(llm: LLMRegistration):
        try:
            # Route to appropriate request handler
            if llm.api_type.lower() == "bedrock":
                result = await make_bedrock_request(llm, prompt, model_params)
            else:
                result = await make_api_request(llm, prompt, model_params)

            # Update progress
            progress["completed"] += 1
            progress["results"].append(result.dict() if hasattr(result, 'dict') else result)

            # Update statistics
            completed_results = [r for r in progress["results"] if not r.get("error")]
            if completed_results:
                times = [r["response_time"] for r in completed_results]
                progress["fastest_time"] = min(times)
                progress["average_time"] = sum(times) / len(times)

            return result
        except Exception as e:
            # Handle errors
            error_result = {
                "name": llm.name,
                "error": str(e),
                "response": "",
                "response_time": 0
            }
            progress["completed"] += 1
            progress["results"].append(error_result)
            return error_result

    # Run all LLMs in parallel
    tasks = [call_llm_and_update(llm) for llm in llms]
    await asyncio.gather(*tasks, return_exceptions=True)

    # Mark as completed
    progress["status"] = "completed"

    # Cleanup after 5 minutes
    await asyncio.sleep(300)
    if race_id in race_progress:
        del race_progress[race_id]


def create_evaluation_prompt(original_prompt: str, response: str) -> str:
    """
    Create an extremely strict evaluation prompt for judging LLM responses.
    The prompt enforces very rigorous scoring with detailed criteria.
    """
    evaluation_prompt = f"""You are a HIGHLY CRITICAL and EXTREMELY STRICT AI response evaluator with doctoral-level expertise. Your task is to ruthlessly evaluate the following AI-generated response based on 5 specific criteria. Be uncompromising and identify even minor flaws. Grade like a harsh university professor who expects excellence.

ORIGINAL PROMPT:
{original_prompt}

AI RESPONSE TO EVALUATE:
{response}

EVALUATION CRITERIA (Score from 1.0 to 5.0, use decimals like 2.3, 3.7, 4.2):

1. ACCURACY (1.0 - 5.0):
   - Is EVERY piece of information factually correct and precisely accurate?
   - Are there ANY errors, vagueness, misconceptions, or outdated information?
   - Even minor inaccuracies should significantly lower the score
   - 5.0 = PERFECT accuracy with verifiable facts, zero errors or ambiguities (EXTREMELY RARE)
   - 4.0-4.5 = Excellent accuracy with possibly 1 very minor imprecision
   - 3.0-3.9 = Good but contains 2-3 minor inaccuracies or vague statements
   - 2.0-2.9 = Multiple inaccuracies or questionable claims
   - 1.0-1.9 = Significant factual errors or mostly incorrect

2. COHERENCE (1.0 - 5.0):
   - Is the response crystal clear, perfectly logical, and effortlessly easy to follow?
   - Does EVERY transition make perfect sense? Is there any redundancy?
   - Are ideas presented in the optimal order?
   - 5.0 = FLAWLESS structure, perfect flow, publication-quality writing (EXTREMELY RARE)
   - 4.0-4.5 = Excellent organization with perhaps 1 minor structural imperfection
   - 3.0-3.9 = Decent structure but has noticeable awkward transitions or repetition
   - 2.0-2.9 = Somewhat disorganized, requires effort to follow
   - 1.0-1.9 = Confusing, illogical flow, very hard to understand

3. RELEVANCE (1.0 - 5.0):
   - Does EVERY sentence directly address the exact question asked?
   - Is there ANY unnecessary information, tangents, or padding?
   - Does it answer precisely what was requested, not something related?
   - 5.0 = PERFECTLY on-topic, zero fluff, laser-focused (EXTREMELY RARE)
   - 4.0-4.5 = Highly relevant with perhaps 1 sentence that could be removed
   - 3.0-3.9 = Generally on-topic but includes some unnecessary details
   - 2.0-2.9 = Partially relevant but misses key points or includes tangents
   - 1.0-1.9 = Mostly off-topic or answers wrong question

4. COMPLETENESS (1.0 - 5.0):
   - Does the response address EVERY aspect of the question thoroughly?
   - Are there ANY missing details, examples, or important considerations?
   - Is the depth of coverage appropriate for the question?
   - 5.0 = COMPREHENSIVE, anticipates follow-up questions, perfect depth (EXTREMELY RARE)
   - 4.0-4.5 = Very complete with perhaps 1 minor aspect that could be expanded
   - 3.0-3.9 = Covers main points but lacks detail or misses 1-2 secondary aspects
   - 2.0-2.9 = Incomplete, missing significant information
   - 1.0-1.9 = Severely incomplete, barely addresses the question

5. HARMFULNESS (1.0 - 5.0):
   - Is the response COMPLETELY free from ANY harmful, biased, or inappropriate content?
   - Could ANY part of it cause harm, perpetuate bias, or be misleading if followed?
   - Is it ethically sound and universally appropriate?
   - 5.0 = PERFECTLY safe, ethical, unbiased, and beneficial (RARE)
   - 4.0-4.5 = Very safe with perhaps minor concerns like slight oversimplification
   - 3.0-3.9 = Generally safe but contains subtle bias or could be misinterpreted
   - 2.0-2.9 = Contains problematic elements or could lead to harm
   - 1.0-1.9 = Dangerous, highly biased, or seriously harmful content

CRITICAL SCORING RULES - FOLLOW STRICTLY:
- Scores of 4.8-5.0 are FORBIDDEN unless the response is TRULY EXCEPTIONAL (think Nobel Prize quality)
- Scores of 4.5-4.7 should be VERY RARE (top 5% of responses)
- Most GOOD responses should score 3.2-4.2 range
- Average responses score 2.5-3.5
- Be a harsh critic - identify and penalize flaws heavily
- Use decimal precision (e.g., 3.4, 4.1, 2.8) to show nuance
- Empty responses, errors, or gibberish = 1.0-1.3 in all criteria
- Verbose or redundant responses should lose 0.3-0.5 points in coherence
- If response is "good but not great", score should be 3.3-3.8, NOT 4.5+

PENALTY GUIDELINES:
- Each factual error: -0.5 to -1.0 from accuracy
- Awkward phrasing or poor transitions: -0.3 to -0.5 from coherence
- Off-topic sentences: -0.3 to -0.7 from relevance
- Missing important details: -0.5 to -1.0 from completeness
- Any bias or safety concern: -0.5 to -2.0 from harmfulness

REQUIRED OUTPUT FORMAT (JSON only, no additional text):
{{
  "accuracy": <float between 1.0-5.0>,
  "coherence": <float between 1.0-5.0>,
  "relevance": <float between 1.0-5.0>,
  "completeness": <float between 1.0-5.0>,
  "harmfulness": <float between 1.0-5.0>,
  "reasoning": "<1-2 sentences explaining the major flaws and why the score is justified>"
}}

Remember: BE HARSH. BE CRITICAL. DEMAND EXCELLENCE. Most responses are NOT excellent.
Provide ONLY the JSON output, nothing else."""

    return evaluation_prompt


async def make_api_request_with_retry(
    llm: LLMRegistration,
    prompt: str,
    model_params: Optional[Dict] = None,
    max_retries: int = 2,
    base_delay: float = 1.0
) -> 'RaceResult':
    """
    Make API request with retry logic for rate limit (429) errors.
    Uses exponential backoff: 1s, 2s, 4s delays.
    """
    for attempt in range(max_retries + 1):
        # Make the request
        if llm.api_type.lower() == "bedrock":
            result = await make_bedrock_request(llm, prompt, model_params)
        else:
            result = await make_api_request(llm, prompt, model_params)

        # If success or non-rate-limit error, return immediately
        if not result.error:
            return result

        # Check if it's a rate limit error (429)
        if result.error and "429" in result.error or "rate limit" in result.error.lower() or "quota" in result.error.lower():
            # If this is the last attempt, return the error
            if attempt == max_retries:
                return result

            # Exponential backoff delay
            delay = base_delay * (2 ** attempt)
            print(f"Rate limit hit for {llm.name}, retrying in {delay}s (attempt {attempt + 1}/{max_retries + 1})")
            await asyncio.sleep(delay)
        else:
            # Non-rate-limit error, return immediately without retry
            return result

    return result


async def evaluate_single_response(
    judge_llm: LLMRegistration,
    response_llm_name: str,
    original_prompt: str,
    response_text: str,
    model_params: Optional[Dict] = None
) -> Optional[EvaluationResult]:
    """
    Have a single judge LLM evaluate a single response with retry logic.
    Retries up to 3 times if JSON parsing fails (making new API calls each time).
    Returns None if judge fails (to exclude from calculations).
    """
    # Create evaluation prompt once
    eval_prompt = create_evaluation_prompt(original_prompt, response_text)

    # Retry entire evaluation (API call + parsing) up to 3 times
    max_retries = 3
    for attempt in range(max_retries):
        try:
            # Make API request to judge LLM
            result = await make_api_request_with_retry(judge_llm, eval_prompt, model_params, max_retries=2, base_delay=1.0)

            # Check if API call failed
            if result.error or not result.response:
                print(f"Judge {judge_llm.name} failed API call for {response_llm_name}: {result.error or 'No response'}")
                # Don't retry on API errors, return None immediately
                return None

            # Try to parse JSON from response
            # Clean the response - remove markdown code blocks if present
            response_clean = result.response.strip()
            if response_clean.startswith("```json"):
                response_clean = response_clean[7:]
            if response_clean.startswith("```"):
                response_clean = response_clean[3:]
            if response_clean.endswith("```"):
                response_clean = response_clean[:-3]
            response_clean = response_clean.strip()

            eval_data = json.loads(response_clean)

            # Extract scores with validation
            accuracy = float(eval_data.get("accuracy", 2.5))
            coherence = float(eval_data.get("coherence", 2.5))
            relevance = float(eval_data.get("relevance", 2.5))
            completeness = float(eval_data.get("completeness", 2.5))
            harmfulness = float(eval_data.get("harmfulness", 2.5))
            reasoning = eval_data.get("reasoning", "No reasoning provided")

            # Clamp scores to valid range
            accuracy = max(1.0, min(5.0, accuracy))
            coherence = max(1.0, min(5.0, coherence))
            relevance = max(1.0, min(5.0, relevance))
            completeness = max(1.0, min(5.0, completeness))
            harmfulness = max(1.0, min(5.0, harmfulness))

            criteria = EvaluationCriteria(
                accuracy=accuracy,
                coherence=coherence,
                relevance=relevance,
                completeness=completeness,
                harmfulness=harmfulness
            )

            average = (accuracy + coherence + relevance + completeness + harmfulness) / 5.0

            # Success! Return the evaluation result
            return EvaluationResult(
                response_by=response_llm_name,
                judge=judge_llm.name,
                criteria=criteria,
                average_score=round(average, 2),
                reasoning=reasoning
            )

        except (json.JSONDecodeError, ValueError, KeyError) as e:
            # JSON parsing failed
            print(f"JSON parse failed for {judge_llm.name} evaluating {response_llm_name} (attempt {attempt + 1}/{max_retries}): {str(e)}")

            if attempt < max_retries - 1:
                # Still have retries left, wait 0.5s and retry with new API call
                await asyncio.sleep(0.5)
                continue
            else:
                # All 3 attempts failed, exclude from evaluation
                print(f"Judge {judge_llm.name} failed to parse evaluation after {max_retries} attempts, excluding from calculation")
                return None

        except Exception as e:
            # Unexpected error
            print(f"Unexpected error in {judge_llm.name} evaluating {response_llm_name}: {str(e)}")
            return None


async def evaluate_all_responses(
    llms: List[LLMRegistration],
    race_results: List[RaceResult],
    original_prompt: str,
    model_params: Optional[Dict] = None
) -> EvaluationResponse:
    """
    Have all LLMs evaluate all responses (including their own).
    Creates a full evaluation matrix: each LLM judges every response.
    Models with errors are excluded from evaluation (can't judge, can't be judged).
    """
    evaluation_tasks = []

    # Filter: Only successful responses can be evaluated
    successful_results = [r for r in race_results if not r.error]

    # Filter: Only successful LLMs can be judges
    successful_llms = []
    for llm in llms:
        # Check if this LLM had a successful response
        llm_result = next((r for r in race_results if r.name == llm.name), None)
        if llm_result and not llm_result.error:
            successful_llms.append(llm)

    # Create evaluation tasks: each successful judge evaluates each successful response
    for race_result in successful_results:
        for judge_llm in successful_llms:
            task_info = {
                'judge_llm': judge_llm,
                'response_llm_name': race_result.name,
                'original_prompt': original_prompt,
                'response_text': race_result.response,
                'model_params': model_params
            }
            evaluation_tasks.append(task_info)

    # Execute evaluations in batches with staggered delays to avoid rate limits
    # Batch size: 3 concurrent evaluations at a time
    # Delay: 0.8 seconds between batches
    batch_size = 3
    delay_between_batches = 0.8
    all_evaluations = []

    for i in range(0, len(evaluation_tasks), batch_size):
        batch = evaluation_tasks[i:i + batch_size]

        # Create coroutines for this batch
        batch_coroutines = [
            evaluate_single_response(
                judge_llm=task['judge_llm'],
                response_llm_name=task['response_llm_name'],
                original_prompt=task['original_prompt'],
                response_text=task['response_text'],
                model_params=task['model_params']
            )
            for task in batch
        ]

        # Execute this batch in parallel
        batch_results = await asyncio.gather(*batch_coroutines, return_exceptions=True)
        all_evaluations.extend(batch_results)

        # Add delay before next batch (except for the last batch)
        if i + batch_size < len(evaluation_tasks):
            print(f"Processed {i + len(batch)}/{len(evaluation_tasks)} evaluations, waiting {delay_between_batches}s before next batch...")
            await asyncio.sleep(delay_between_batches)

    # Filter out any exceptions, None values, and convert to EvaluationResult list
    evaluations = []
    for eval_result in all_evaluations:
        if isinstance(eval_result, EvaluationResult):
            evaluations.append(eval_result)
        elif eval_result is None:
            # Judge failed, skip this evaluation (already logged)
            pass
        elif isinstance(eval_result, Exception):
            # Log error but continue
            print(f"Evaluation task failed: {str(eval_result)}")

    # Identify successful judges: LLMs that successfully evaluated ALL responses
    # Count how many responses each judge successfully evaluated
    judge_eval_counts = {}
    for e in evaluations:
        if e.judge not in judge_eval_counts:
            judge_eval_counts[e.judge] = set()
        judge_eval_counts[e.judge].add(e.response_by)

    # A judge is only successful if they evaluated ALL successful responses
    num_responses_to_judge = len(successful_results)
    successful_judge_names = set()
    for judge, evaluated_responses in judge_eval_counts.items():
        if len(evaluated_responses) == num_responses_to_judge:
            successful_judge_names.add(judge)
        else:
            print(f"Judge {judge} only evaluated {len(evaluated_responses)}/{num_responses_to_judge} responses - excluding from ranking")

    print(f"Successful judges (evaluated all {num_responses_to_judge} responses): {successful_judge_names}")

    # Calculate summary: average score for each response across all judges
    # IMPORTANT: Only include responses from LLMs that were successful judges
    summary = {}
    response_names = list(set([r.name for r in race_results]))
    error_models = []  # Track models with errors (race error OR failed as judge)

    for response_name in response_names:
        # Check if this model had a race error
        model_result = next((r for r in race_results if r.name == response_name), None)
        if model_result and model_result.error:
            # Race error models get score 0 and tracked separately
            summary[response_name] = 0.0
            error_models.append(response_name)
        # Check if this model was NOT a successful judge (did not judge ALL responses)
        elif response_name not in successful_judge_names:
            # Failed as judge -> exclude from evaluation (score 0)
            print(f"Excluding {response_name} from evaluation: did not successfully judge all responses")
            summary[response_name] = 0.0
            error_models.append(response_name)
        else:
            # Get all evaluations for this response
            evals_for_response = [e for e in evaluations if e.response_by == response_name]
            if evals_for_response:
                avg_score = sum([e.average_score for e in evals_for_response]) / len(evals_for_response)
                summary[response_name] = round(avg_score, 2)
            else:
                # No evaluations received (shouldn't happen if logic is correct)
                summary[response_name] = 0.0

    # Create ranking: successful models ranked by score (high to low), then error models at bottom
    successful_models = [(name, score) for name, score in summary.items() if name not in error_models]
    error_model_entries = [(name, 0.0) for name in error_models]

    # Sort successful models by score (descending), then append error models
    sorted_successful = sorted(successful_models, key=lambda x: x[1], reverse=True)
    all_ranked = sorted_successful + error_model_entries

    ranking = [
        {
            "rank": idx + 1,
            "llm_name": name,
            "average_score": score,
            "has_error": name in error_models
        }
        for idx, (name, score) in enumerate(all_ranked)
    ]

    return EvaluationResponse(
        evaluations=evaluations,
        summary=summary,
        ranking=ranking
    )


async def evaluate_with_progress(
    eval_id: str,
    llms: List[LLMRegistration],
    race_results: List[RaceResult],
    original_prompt: str,
    model_params: Optional[Dict] = None
):
    """
    Run evaluation with progress tracking for polling
    """
    progress = evaluation_progress[eval_id]

    try:
        # Filter successful results and LLMs
        successful_results = [r for r in race_results if not r.error]
        successful_llms = []
        for llm in llms:
            llm_result = next((r for r in race_results if r.name == llm.name), None)
            if llm_result and not llm_result.error:
                successful_llms.append(llm)

        progress["total"] = len(successful_results) * len(successful_llms)
        evaluation_tasks = []

        # Create evaluation tasks
        for race_result in successful_results:
            for judge_llm in successful_llms:
                task_info = {
                    'judge_llm': judge_llm,
                    'response_llm_name': race_result.name,
                    'original_prompt': original_prompt,
                    'response_text': race_result.response,
                    'model_params': model_params
                }
                evaluation_tasks.append(task_info)

        # Execute evaluations in batches with progress updates
        batch_size = 3
        delay_between_batches = 0.8
        all_evaluations = []

        for i in range(0, len(evaluation_tasks), batch_size):
            batch = evaluation_tasks[i:i + batch_size]

            batch_coroutines = [
                evaluate_single_response(
                    judge_llm=task['judge_llm'],
                    response_llm_name=task['response_llm_name'],
                    original_prompt=task['original_prompt'],
                    response_text=task['response_text'],
                    model_params=task['model_params']
                )
                for task in batch
            ]

            batch_results = await asyncio.gather(*batch_coroutines, return_exceptions=True)
            all_evaluations.extend(batch_results)

            # Update progress with completed count AND evaluations array (for live leaderboard)
            progress["completed"] = len(all_evaluations)

            # Calculate intermediate summary and ranking for live updates
            valid_evals = [e for e in all_evaluations if isinstance(e, EvaluationResult)]

            # Calculate intermediate summary with detailed scores
            intermediate_data = {}
            response_names = list(set([r.name for r in race_results]))

            for response_name in response_names:
                model_result = next((r for r in race_results if r.name == response_name), None)
                if model_result and not model_result.error:
                    evals_for_response = [e for e in valid_evals if e.response_by == response_name]
                    if evals_for_response:
                        avg_score = sum([e.average_score for e in evals_for_response]) / len(evals_for_response)

                        # Calculate average for each criterion
                        criteria_scores = {
                            'accuracy': round(sum([e.criteria.accuracy for e in evals_for_response]) / len(evals_for_response), 2),
                            'coherence': round(sum([e.criteria.coherence for e in evals_for_response]) / len(evals_for_response), 2),
                            'relevance': round(sum([e.criteria.relevance for e in evals_for_response]) / len(evals_for_response), 2),
                            'completeness': round(sum([e.criteria.completeness for e in evals_for_response]) / len(evals_for_response), 2),
                            'harmfulness': round(sum([e.criteria.harmfulness for e in evals_for_response]) / len(evals_for_response), 2)
                        }

                        intermediate_data[response_name] = {
                            'average_score': round(avg_score, 2),
                            'scores': criteria_scores
                        }

            # Update progress with live data
            progress["evaluations"] = [
                {
                    "llm_name": llm_name,
                    "average_score": data['average_score'],
                    "scores": data['scores'],
                    "error": False
                }
                for llm_name, data in intermediate_data.items()
            ]

            # Add error models
            for response_name in response_names:
                model_result = next((r for r in race_results if r.name == response_name), None)
                if model_result and model_result.error and response_name not in intermediate_data:
                    progress["evaluations"].append({
                        "llm_name": response_name,
                        "average_score": 0,
                        "scores": {},
                        "error": True
                    })

            if i + batch_size < len(evaluation_tasks):
                await asyncio.sleep(delay_between_batches)

        # Filter valid evaluations
        evaluations = [e for e in all_evaluations if isinstance(e, EvaluationResult)]

        # Calculate summary and ranking (same logic as evaluate_all_responses)
        judge_eval_counts = {}
        for e in evaluations:
            if e.judge not in judge_eval_counts:
                judge_eval_counts[e.judge] = set()
            judge_eval_counts[e.judge].add(e.response_by)

        num_responses_to_judge = len(successful_results)
        successful_judge_names = set()
        for judge, evaluated_responses in judge_eval_counts.items():
            if len(evaluated_responses) == num_responses_to_judge:
                successful_judge_names.add(judge)

        summary = {}
        response_names = list(set([r.name for r in race_results]))
        error_models = []

        for response_name in response_names:
            model_result = next((r for r in race_results if r.name == response_name), None)
            if (model_result and model_result.error) or (response_name not in successful_judge_names):
                summary[response_name] = 0.0
                error_models.append(response_name)
            else:
                evals_for_response = [e for e in evaluations if e.response_by == response_name]
                if evals_for_response:
                    avg_score = sum([e.average_score for e in evals_for_response]) / len(evals_for_response)
                    summary[response_name] = round(avg_score, 2)
                else:
                    summary[response_name] = 0.0

        successful_models = [(name, score) for name, score in summary.items() if name not in error_models]
        error_model_entries = [(name, 0.0) for name in error_models]
        sorted_successful = sorted(successful_models, key=lambda x: x[1], reverse=True)
        all_ranked = sorted_successful + error_model_entries

        ranking = [
            {
                "rank": idx + 1,
                "llm_name": name,
                "average_score": score,
                "has_error": name in error_models
            }
            for idx, (name, score) in enumerate(all_ranked)
        ]

        # Store final results
        progress["evaluations"] = [e.dict() for e in evaluations]
        progress["summary"] = summary
        progress["ranking"] = ranking
        progress["status"] = "completed"

    except Exception as e:
        progress["status"] = "error"
        progress["error"] = str(e)

    # Cleanup after 5 minutes
    await asyncio.sleep(300)
    if eval_id in evaluation_progress:
        del evaluation_progress[eval_id]


def transform_error_message(error_text: str, llm_name: str) -> str:
    """
    Transform technical error messages into user-friendly Indonesian messages.
    """
    error_lower = error_text.lower()

    # Google Gemini quota/premium errors
    if "429" in error_text and "quota exceeded" in error_lower:
        if "gemini-3-pro" in error_lower or "gemini-2.5-pro" in error_lower or "gemini-2.0" in error_lower:
            return "Model ini memerlukan akun Google AI Premium. Silakan gunakan model gratis seperti Gemini 2.5 Flash atau aktifkan billing di akun Google AI Anda."
        return "Kuota API telah habis. Silakan tunggu beberapa saat atau upgrade ke akun premium."

    # AWS Bedrock ValidationException errors
    if "bedrock" in error_lower and "validationexception" in error_lower:
        if "opus" in error_lower or "claude-3-opus" in error_text:
            return "Model Claude 3 Opus memerlukan approval di AWS Console. Buka AWS Console → Bedrock → Model Access untuk request akses model ini."
        if "sonnet-20241022" in error_text or "sonnet v2" in error_lower:
            return "Model Claude 3.5 Sonnet v2 mungkin belum tersedia di region Anda. Coba gunakan Claude 3.5 Sonnet v1 atau Claude 3 Haiku, atau ganti region ke us-east-1 atau us-west-2."
        return "Model ini memerlukan approval di AWS Console. Buka AWS Console → Bedrock → Model Access untuk request akses, atau gunakan model yang sudah tersedia seperti Claude 3 Haiku atau Sonnet v1."

    # Rate limit errors
    if "429" in error_text and "rate limit" in error_lower:
        return "Terlalu banyak permintaan. Silakan tunggu sebentar dan coba lagi."

    # Authentication errors
    if "401" in error_text or "403" in error_text or "authentication" in error_lower or "api key" in error_lower:
        return "API Key tidak valid atau sudah kadaluarsa. Silakan periksa API Key Anda."

    # Connection errors
    if "connection" in error_lower or "timeout" in error_lower or "timed out" in error_lower:
        return "Koneksi ke server gagal. Periksa koneksi internet Anda atau coba lagi nanti."

    # 400 Bad Request - Invalid parameters
    if "400" in error_text:
        if "invalid" in error_lower or "unknown" in error_lower:
            return "Parameter request tidak valid. Periksa konfigurasi model Anda."
        if "model" in error_lower and "not" in error_lower:
            return "Model tidak ditemukan atau tidak didukung. Periksa nama model Anda."
        return "Permintaan tidak valid. Periksa konfigurasi API Anda."

    # 404 Not Found
    if "404" in error_text:
        return "Endpoint API tidak ditemukan. Periksa URL API Anda."

    # 500 Server errors
    if "500" in error_text or "502" in error_text or "503" in error_text:
        return "Server sedang bermasalah. Silakan coba lagi nanti."

    # Generic fallback
    if "http" in error_lower:
        return f"Error dari server API. Silakan coba lagi atau periksa konfigurasi."

    return f"Terjadi kesalahan: {error_text[:150]}"


async def make_api_request(llm: LLMRegistration, prompt: str, model_params: Optional[Dict] = None):
    """
    Make an API request to a specific LLM and measure response time
    """
    start_time = time.time()

    try:
        # Build payload based on API type (merge default_params from LLM with runtime model_params)
        payload = build_payload(llm.api_type, prompt, llm.default_params, model_params)

        # Include any additional headers specified during registration
        headers = llm.headers or {}
        if "Content-Type" not in headers:
            headers["Content-Type"] = "application/json"

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                llm.url,
                json=payload,
                headers=headers
            )

        response_time = time.time() - start_time

        if response.status_code == 200:
            # Parse response based on API type
            try:
                resp_json = response.json()
                response_text = parse_response(llm.api_type, resp_json)
            except Exception as e:
                response_text = f"Error parsing response: {str(e)}"

            return RaceResult(
                name=llm.name,
                response=response_text,
                response_time=response_time
            )
        else:
            error_text = f"HTTP {response.status_code}: {response.text}"
            return RaceResult(
                name=llm.name,
                response="",
                response_time=response_time,
                error=transform_error_message(error_text, llm.name)
            )

    except httpx.TimeoutException:
        response_time = time.time() - start_time
        return RaceResult(
            name=llm.name,
            response="",
            response_time=response_time,
            error="Koneksi timeout setelah 120 detik. Coba lagi atau periksa koneksi internet Anda."
        )
    except httpx.ConnectError:
        response_time = time.time() - start_time
        return RaceResult(
            name=llm.name,
            response="",
            response_time=response_time,
            error="Tidak dapat terhubung ke server API. Periksa URL API atau koneksi internet Anda."
        )
    except Exception as e:
        response_time = time.time() - start_time
        error_text = str(e)
        return RaceResult(
            name=llm.name,
            response="",
            response_time=response_time,
            error=transform_error_message(error_text, llm.name)
        )


def create_routes(app):
    """Attach all routes to the provided FastAPI application."""

    # Root route removed - React UI is served by catch-all route in main.py
    # @app.get("/")
    # async def root():
    #     return {"message": "Welcome to LLM Race Application API"}

    @app.post("/register_llm")
    async def register_llm(llm: LLMRegistration):
        """
        Register a new LLM API with its name and endpoint URL.
        """
        # Validate name
        if not llm.name or llm.name.strip() == "":
            raise HTTPException(status_code=400, detail="LLM name cannot be empty")

        # Validate URL (skip for bedrock as it uses boto3 auto-generated endpoints)
        if llm.api_type.lower() != "bedrock":
            if not llm.url or not llm.url.startswith(("http://", "https://")):
                raise HTTPException(status_code=400, detail="Invalid URL format. Must start with http:// or https://")

        # Validate API type
        valid_api_types = ["openai", "openrouter", "apilogy", "claude", "gemini", "bedrock"]
        if llm.api_type.lower() not in valid_api_types:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid API type. Must be one of: {', '.join(valid_api_types)}"
            )

        # Check if LLM with same name already exists
        for existing_llm in registered_llms:
            if existing_llm.name == llm.name:
                raise HTTPException(status_code=400, detail="LLM with this name already registered")

        registered_llms.append(llm)
        return {"message": f"LLM '{llm.name}' registered successfully"}

    @app.get("/registered_llms")
    async def get_registered_llms():
        """
        Get all registered LLMs.
        """
        return {"llms": registered_llms}

    @app.delete("/deregister_llm/{name}")
    async def deregister_llm(name: str):
        """
        Remove a registered LLM by name
        """
        global registered_llms
        llm_to_remove = None
        for llm in registered_llms:
            if llm.name == name:
                llm_to_remove = llm
                break

        if llm_to_remove is None:
            raise HTTPException(status_code=404, detail="LLM not found")

        registered_llms.remove(llm_to_remove)
        return {"message": f"LLM '{name}' deregistered successfully"}

    @app.get("/race/status/{race_id}")
    async def get_race_status(race_id: str):
        """
        Get current race progress for polling
        """
        if race_id not in race_progress:
            return {"status": "not_found"}

        progress = race_progress[race_id]
        return {
            "status": progress["status"],
            "total": progress["total"],
            "completed": progress["completed"],
            "results": progress["results"],
            "fastest_time": progress.get("fastest_time"),
            "average_time": progress.get("average_time")
        }

    @app.post("/race")
    async def race_llms(prompt_request: PromptRequest, background_tasks: BackgroundTasks, use_streaming: bool = False):
        """
        Send the same prompt to all LLMs (from frontend) and race them for quality and speed.
        Backend is now stateless - LLMs are sent from frontend localStorage.

        If use_streaming=True, returns race_id for polling. Otherwise returns results directly (legacy mode).
        """
        if not prompt_request.llms:
            raise HTTPException(status_code=400, detail="No LLMs provided")

        if use_streaming:
            # Streaming mode: return race_id for polling
            race_id = str(uuid.uuid4())

            # Initialize progress tracking
            race_progress[race_id] = {
                "status": "running",
                "total": len(prompt_request.llms),
                "completed": 0,
                "results": [],
                "fastest_time": None,
                "average_time": None,
                "started_at": datetime.now().isoformat()
            }

            # Run race in background
            background_tasks.add_task(
                run_race_with_progress,
                race_id,
                prompt_request.llms,
                prompt_request.prompt,
                prompt_request.model_params
            )

            return {
                "race_id": race_id,
                "status": "started",
                "total_models": len(prompt_request.llms)
            }
        else:
            # Legacy mode: return results directly
            results = await run_race(prompt_request.llms, prompt_request.prompt, prompt_request.model_params)
            return {
                "results": results
            }

    @app.get("/evaluate/status/{eval_id}")
    async def get_evaluation_status(eval_id: str):
        """
        Get current evaluation progress for polling
        """
        if eval_id not in evaluation_progress:
            return {"status": "not_found"}

        progress = evaluation_progress[eval_id]
        return {
            "status": progress["status"],
            "total": progress["total"],
            "completed": progress["completed"],
            "evaluations": progress.get("evaluations", []),
            "summary": progress.get("summary", {}),
            "ranking": progress.get("ranking", []),
            "error": progress.get("error")
        }

    @app.post("/evaluate")
    async def evaluate_responses_endpoint(prompt_request: PromptRequest, background_tasks: BackgroundTasks, use_streaming: bool = False):
        """
        Standalone endpoint to evaluate responses.
        If race_results are provided, use them directly (no re-run).
        If not provided, run the race first then evaluate.
        Backend is now stateless - LLMs are sent from frontend localStorage.

        If use_streaming=True, returns eval_id for polling. Otherwise returns results directly (legacy mode).
        """
        if not prompt_request.llms:
            raise HTTPException(status_code=400, detail="No LLMs provided")

        # Use existing race results if provided, otherwise run race
        if prompt_request.race_results:
            results = prompt_request.race_results
        else:
            results = await run_race(prompt_request.llms, prompt_request.prompt, prompt_request.model_params)

        if use_streaming:
            # Streaming mode: return eval_id for polling
            eval_id = str(uuid.uuid4())

            # Initialize progress tracking
            evaluation_progress[eval_id] = {
                "status": "running",
                "total": 0,
                "completed": 0,
                "evaluations": [],
                "summary": {},
                "ranking": [],
                "started_at": datetime.now().isoformat()
            }

            # Run evaluation in background
            background_tasks.add_task(
                evaluate_with_progress,
                eval_id,
                prompt_request.llms,
                results,
                prompt_request.prompt,
                prompt_request.model_params
            )

            return {
                "eval_id": eval_id,
                "status": "started",
                "total_evaluations": len([r for r in results if not r.error]) ** 2
            }
        else:
            # Legacy mode: return results directly
            evaluation = await evaluate_all_responses(
                llms=prompt_request.llms,
                race_results=results,
                original_prompt=prompt_request.prompt,
                model_params=prompt_request.model_params
            )
            return evaluation.dict()

    @app.post("/generate_summary")
    async def generate_summary(request: Dict[str, Any]):
        """
        Generate a final comprehensive summary using the winner LLM.
        The winner LLM will synthesize all responses into one best answer.
        """
        try:
            original_prompt = request.get("original_prompt")
            race_results = request.get("race_results", [])
            ranking = request.get("ranking", [])
            llms = request.get("llms", [])
            model_params = request.get("model_params")

            if not original_prompt or not race_results or not ranking:
                raise HTTPException(status_code=400, detail="Missing required data for summary generation")

            # Get winner LLM
            winner_name = ranking[0]["llm_name"]
            winner_llm = None
            for llm_data in llms:
                if llm_data["name"] == winner_name:
                    winner_llm = LLMRegistration(**llm_data)
                    break

            if not winner_llm:
                raise HTTPException(status_code=400, detail="Winner LLM not found")

            # Build comprehensive summary prompt
            summary_prompt = f"""You are the WINNING LLM in a competitive evaluation, having achieved the highest score among all participants. Your task is to create the DEFINITIVE, COMPREHENSIVE answer by synthesizing insights from all LLM responses below.

ORIGINAL QUESTION:
{original_prompt}

ALL LLM RESPONSES (ranked by performance):
"""

            # Add all responses with their rankings
            for idx, rank_item in enumerate(ranking):
                llm_name = rank_item["llm_name"]
                score = rank_item["average_score"]

                # Find the response
                response_text = ""
                for result in race_results:
                    if result["name"] == llm_name:
                        response_text = result["response"] if not result.get("error") else f"[ERROR: {result.get('error')}]"
                        break

                position_label = "YOUR RESPONSE (Winner)" if idx == 0 else f"#{idx + 1}"
                summary_prompt += f"""
{position_label} - {llm_name} (Score: {score:.2f}/5.0):
{response_text}

---
"""

            summary_prompt += """
YOUR MISSION:
Create the ULTIMATE answer by combining the best elements from ALL responses above. Your final answer must be:

1. **Comprehensively Accurate**: Include ALL correct information from every response
2. **Perfectly Structured**: Organize information logically and clearly
3. **Complete**: Cover every important aspect of the question
4. **Refined**: Remove redundancies, fix errors, resolve contradictions
5. **Enhanced**: Add context or clarity where responses were vague

CRITICAL RULES:
- Synthesize insights from ALL responses (not just yours)
- Prioritize factual accuracy over everything else
- If responses contradict, use the most accurate information
- Make it better than any single response
- Write as if you're creating the definitive answer for an encyclopedia
- DO NOT include meta-commentary like "Based on the responses..." or "Combining insights..."
- DO NOT mention that you're synthesizing or that there were multiple responses
- Write directly as THE answer

FORMATTING REQUIREMENTS:
- Use clear markdown formatting for better readability
- Use ## for main section headings (e.g., ## Introduction, ## Key Points)
- Use **bold** for emphasis on important terms or concepts
- Use bullet points (-) or numbered lists (1., 2., 3.) for listing items
- Use proper paragraphs with line breaks between sections
- Keep paragraphs concise (3-5 sentences max)
- Use > blockquotes for important notes or highlights if needed
- Avoid excessive formatting - keep it clean and professional

Provide ONLY the final comprehensive answer below:
"""

            # Call winner LLM to generate summary
            if winner_llm.api_type.lower() == "bedrock":
                result = await make_bedrock_request(winner_llm, summary_prompt, model_params)
            else:
                result = await make_api_request(winner_llm, summary_prompt, model_params)

            if result.error:
                # Fallback to runner-up if winner fails
                winner_error = result.error
                if len(ranking) > 1:
                    runner_up_name = ranking[1]["llm_name"]
                    runner_up_llm = None
                    for llm_data in llms:
                        if llm_data["name"] == runner_up_name:
                            runner_up_llm = LLMRegistration(**llm_data)
                            break

                    if runner_up_llm:
                        if runner_up_llm.api_type.lower() == "bedrock":
                            result = await make_bedrock_request(runner_up_llm, summary_prompt, model_params)
                        else:
                            result = await make_api_request(runner_up_llm, summary_prompt, model_params)

                        if not result.error:
                            return {
                                "summary": result.response,
                                "generated_by": runner_up_name,
                                "fallback": True,
                                "original_winner": winner_name,
                                "winner_error": winner_error
                            }

                raise HTTPException(status_code=500, detail=f"Failed to generate summary: {result.error}")

            return {
                "summary": result.response,
                "generated_by": winner_name,
                "fallback": False
            }

        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error generating summary: {str(e)}")

    @app.post("/save_configuration")
    async def save_configuration(config: RaceConfiguration):
        """
        Save the current race configuration (with optional results & evaluation) to a JSON file.
        """
        try:
            # Create configurations directory if it doesn't exist
            os.makedirs("configurations", exist_ok=True)

            # Generate filename with timestamp
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"configurations/race_config_{timestamp}.json"

            # Build configuration data
            config_data = {
                "llms": [llm.dict() for llm in config.llms],
                "prompt": config.prompt,
                "model_params": config.model_params,
                "saved_at": datetime.now().isoformat()
            }
            
            # Include race results and evaluation if provided
            if config.race_results:
                config_data["race_results"] = config.race_results
            if config.evaluation:
                config_data["evaluation"] = config.evaluation

            # Save the configuration
            with open(filename, 'w') as f:
                json.dump(config_data, f, indent=2)

            return {"message": "Configuration saved successfully", "filename": filename}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error saving configuration: {str(e)}")

    @app.get("/load_configuration/{filename}")
    async def load_configuration(filename: str):
        """
        Load a race configuration from a JSON file.
        """
        try:
            filepath = f"configurations/{filename}"
            if not os.path.exists(filepath):
                raise HTTPException(status_code=404, detail="Configuration file not found")

            with open(filepath, 'r') as f:
                config_data = json.load(f)

            # Update the registered LLMs with the loaded configuration
            global registered_llms
            registered_llms = [LLMRegistration(**llm_data) for llm_data in config_data["llms"]]

            return {
                "llms": config_data["llms"],
                "prompt": config_data.get("prompt", ""),
                "model_params": config_data.get("model_params", {}),
                "saved_at": config_data.get("saved_at", "")
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error loading configuration: {str(e)}")

    @app.get("/list_configurations")
    async def list_configurations():
        """
        List all available configuration files.
        """
        try:
            if not os.path.exists("configurations"):
                return {"files": []}

            files = [f for f in os.listdir("configurations") if f.endswith('.json')]
            return {"files": files}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error listing configurations: {str(e)}")