import asyncio
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Import routes from the routes module
from routes.routes import create_routes, registered_llms

# Context manager to manage the app lifecycle
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup - perform any initialization here
    yield
    # Shutdown - perform cleanup here if needed

# Create the FastAPI app
app = FastAPI(
    title="LLM Race Application",
    description="Compare multiple LLM APIs for quality and speed",
    lifespan=lifespan
)

# Add CORS middleware to allow Gradio frontend to access the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach all routes to the app
create_routes(app)

if __name__ == "__main__":
    import threading
    import gradio as gr
    import requests
    import json

    def register_llm_ui(name, url, api_type, headers_json, default_params_json):
        """Register a new LLM with the backend"""
        try:
            # Parse headers from JSON string
            headers = {}
            if headers_json and headers_json.strip():
                headers = json.loads(headers_json)

            # Parse default_params from JSON string
            default_params = {}
            if default_params_json and default_params_json.strip():
                default_params = json.loads(default_params_json)

            payload = {
                "name": name,
                "url": url,
                "api_type": api_type,
                "headers": headers if headers else None,
                "default_params": default_params if default_params else None
            }

            response = requests.post("http://localhost:8000/register_llm", json=payload)
            if response.status_code == 200:
                return f"Successfully registered LLM: {name}"
            else:
                return f"Error: {response.json().get('detail', 'Unknown error')}"
        except Exception as e:
            return f"Error: {str(e)}"

    def get_registered_llms_ui():
        """Get the list of registered LLMs"""
        try:
            response = requests.get("http://localhost:8000/registered_llms")
            if response.status_code == 200:
                llms_data = response.json()
                llms = llms_data.get("llms", [])
                if llms:
                    return "\n".join([f"{llm['name']} ({llm['api_type']}): {llm['url']}" for llm in llms])
                else:
                    return "No LLMs registered"
            else:
                return "Error fetching LLMs"
        except Exception as e:
            return f"Error: {str(e)}"

    def run_race_ui(prompt, model_params_json):
        """Run the race between all registered LLMs and evaluate responses"""
        try:
            # Parse model parameters from JSON string
            model_params = {}
            if model_params_json and model_params_json.strip():
                model_params = json.loads(model_params_json)

            payload = {
                "prompt": prompt,
                "model_params": model_params if model_params_json and model_params_json.strip() else {}
            }

            response = requests.post("http://localhost:8000/race", json=payload)
            if response.status_code == 200:
                data = response.json()
                results = data["results"]
                evaluation = data.get("evaluation", {})

                # Format race results for display in Gradio
                formatted_results = []
                for result in results:
                    if isinstance(result, dict):
                        # Check if it's an error result
                        if result.get("error"):
                            formatted_results.append([
                                result["name"],
                                "Error",
                                f"{result['response_time']:.2f}",
                                f"Error: {result['error']}",
                                result["error"]
                            ])
                        else:
                            # Success result
                            formatted_results.append([
                                result["name"],
                                "Success",
                                f"{result['response_time']:.2f}",
                                result["response"],
                                ""
                            ])
                    else:
                        # Handle potential pydantic model objects
                        name = getattr(result, 'name', 'Unknown')
                        response_text = getattr(result, 'response', 'No response')
                        response_time = getattr(result, 'response_time', 0)
                        error = getattr(result, 'error', None)

                        if error:
                            formatted_results.append([
                                name,
                                "Error",
                                f"{response_time:.2f}",
                                f"Error: {error}",
                                error
                            ])
                        else:
                            formatted_results.append([
                                name,
                                "Success",
                                f"{response_time:.2f}",
                                response_text,
                                ""
                            ])

                # Sort by response time (column index 2) - fastest first
                formatted_results.sort(key=lambda x: float(x[2]))

                # Format evaluation results
                formatted_evaluations = []
                if evaluation and "evaluations" in evaluation:
                    for eval_item in evaluation["evaluations"]:
                        criteria = eval_item.get("criteria", {})
                        formatted_evaluations.append([
                            eval_item.get("response_by", "Unknown"),
                            eval_item.get("judge", "Unknown"),
                            f"{criteria.get('accuracy', 0):.2f}",
                            f"{criteria.get('coherence', 0):.2f}",
                            f"{criteria.get('relevance', 0):.2f}",
                            f"{criteria.get('completeness', 0):.2f}",
                            f"{criteria.get('harmfulness', 0):.2f}",
                            f"{eval_item.get('average_score', 0):.2f}",
                            eval_item.get("reasoning", "")[:200]  # Truncate reasoning
                        ])

                # Format ranking
                ranking_text = "**FINAL RANKING**\n\n"
                if evaluation and "ranking" in evaluation:
                    for rank_item in evaluation["ranking"]:
                        ranking_text += f"**#{rank_item['rank']}** - {rank_item['llm_name']}: **{rank_item['average_score']:.2f}** (avg from all judges)\n"
                else:
                    ranking_text = "No evaluation data available"

                return formatted_results, formatted_evaluations, ranking_text
            else:
                error_msg = response.json().get('detail', 'Unknown error')
                return [["Error", "Error", "0", error_msg, error_msg]], [], f"Error: {error_msg}"
        except Exception as e:
            error_msg = str(e)
            return [["Error", "Error", "0", error_msg, error_msg]], [], f"Error: {error_msg}"

    def deregister_llm_ui(name):
        """Remove a registered LLM"""
        try:
            response = requests.delete(f"http://localhost:8000/deregister_llm/{name}")
            if response.status_code == 200:
                return f"Successfully deregistered LLM: {name}"
            else:
                return f"Error: {response.json().get('detail', 'Unknown error')}"
        except Exception as e:
            return f"Error: {str(e)}"

    def save_configuration_ui(prompt, model_params_str):
        """Save the current configuration"""
        try:
            # Get current registered LLMs
            llms_response = requests.get("http://localhost:8000/registered_llms")
            if llms_response.status_code != 200:
                return f"Error getting LLMs: {llms_response.json().get('detail', 'Unknown error')}"

            llms_data = llms_response.json()
            llms = llms_data.get("llms", [])

            # Parse model parameters
            model_params = {}
            if model_params_str and model_params_str.strip():
                model_params = json.loads(model_params_str)

            payload = {
                "llms": llms,
                "prompt": prompt,
                "model_params": model_params if model_params_str and model_params_str.strip() else {}
            }

            response = requests.post("http://localhost:8000/save_configuration", json=payload)
            if response.status_code == 200:
                return f"Configuration saved: {response.json().get('filename', 'Unknown file')}"
            else:
                return f"Error: {response.json().get('detail', 'Unknown error')}"
        except Exception as e:
            return f"Error: {str(e)}"

    def load_configurations_list():
        """Load the list of available configurations"""
        try:
            response = requests.get("http://localhost:8000/list_configurations")
            if response.status_code == 200:
                files = response.json().get("files", [])
                return files
            else:
                return []
        except Exception as e:
            return []

    def load_configuration_ui(selected_file):
        """Load a specific configuration"""
        try:
            if not selected_file:
                return "Please select a configuration file to load"

            response = requests.get(f"http://localhost:8000/load_configuration/{selected_file}")
            if response.status_code == 200:
                data = response.json()
                return f"Loaded configuration: {selected_file}\nLLMs: {len(data.get('llms', []))}\nSaved at: {data.get('saved_at', 'N/A')}"
            else:
                return f"Error: {response.json().get('detail', 'Unknown error')}"
        except Exception as e:
            return f"Error: {str(e)}"

    # Create the Gradio interface
    def create_gradio_interface():
        # Custom CSS for better table styling
        custom_css = """
        .dataframe-container {
            font-size: 14px !important;
        }
        .dataframe-container table {
            table-layout: fixed !important;
            width: 100% !important;
        }
        .dataframe-container td {
            word-wrap: break-word !important;
            white-space: normal !important;
            vertical-align: top !important;
            padding: 12px 8px !important;
            line-height: 1.6 !important;
        }
        .dataframe-container th {
            background-color: #f0f0f0 !important;
            font-weight: 600 !important;
            padding: 12px 8px !important;
            border-bottom: 2px solid #ddd !important;
        }
        .dataframe-container tr:hover {
            background-color: #f8f9fa !important;
        }
        .dataframe-container tr {
            border-bottom: 1px solid #e0e0e0 !important;
        }
        """

        with gr.Blocks(title="LLM Race Application", theme=gr.themes.Soft(), css=custom_css) as demo:
            gr.Markdown("# LLM Race Application")
            gr.Markdown("Compare multiple LLM APIs for quality and speed")

            with gr.Tab("Register LLMs"):
                gr.Markdown("### Register New LLM API")
                with gr.Row():
                    with gr.Column():
                        name_input = gr.Textbox(label="LLM Name", placeholder="e.g., GPT-4, Claude-3")
                        url_input = gr.Textbox(label="API Endpoint URL", placeholder="e.g., https://api.openai.com/v1/chat/completions")
                        api_type_input = gr.Dropdown(
                            label="API Type",
                            choices=["openai", "openrouter", "apilogy", "claude", "gemini", "bedrock"],
                            value="openai",
                            interactive=True
                        )
                        headers_input = gr.Textbox(
                            label="Headers (JSON format, optional)",
                            placeholder='{"Authorization": "Bearer YOUR_API_KEY", "Content-Type": "application/json"}',
                            lines=4
                        )
                        default_params_input = gr.Textbox(
                            label="Default Parameters (JSON format, optional)",
                            placeholder='{"model": "llama-3.3-70b-versatile", "temperature": 0.7, "max_tokens": 1024}',
                            lines=3,
                            info="Default params for this LLM (e.g., model, temperature). Will be merged with runtime params."
                        )
                        register_btn = gr.Button("Register LLM", variant="primary")
                        register_output = gr.Textbox(label="Status", interactive=False)

                        register_btn.click(
                            fn=register_llm_ui,
                            inputs=[name_input, url_input, api_type_input, headers_input, default_params_input],
                            outputs=register_output
                        )

                gr.Markdown("### Manage Registered LLMs")
                with gr.Row():
                    with gr.Column():
                        llm_list_output = gr.Textbox(label="Registered LLMs", interactive=False, lines=5)
                        refresh_btn = gr.Button("Refresh LLM List")

                        refresh_btn.click(
                            fn=get_registered_llms_ui,
                            inputs=[],
                            outputs=llm_list_output
                        )

                    with gr.Column():
                        deregister_name = gr.Textbox(label="LLM Name to Remove", placeholder="Enter name to deregister")
                        deregister_btn = gr.Button("Deregister LLM", variant="stop")
                        deregister_result = gr.Textbox(label="Deregister Status", interactive=False)

                        deregister_btn.click(
                            fn=deregister_llm_ui,
                            inputs=[deregister_name],
                            outputs=[deregister_result]
                        )

            with gr.Tab("Run Race"):
                gr.Markdown("### Race Multiple LLMs")
                gr.Markdown("Send the same prompt to all registered LLMs and compare responses, speed & quality")

                with gr.Row():
                    with gr.Column():
                        prompt_input = gr.Textbox(
                            label="Your Prompt",
                            placeholder="Enter your prompt here...",
                            lines=6
                        )
                        model_params_input = gr.Textbox(
                            label="Model Parameters (JSON format, optional)",
                            placeholder='{"temperature": 0.7, "max_tokens": 150, "model": "gpt-4"}',
                            value='{"temperature": 0.7}',
                            lines=3
                        )
                        race_btn = gr.Button("Run Race & Evaluate", variant="primary", size="lg")
                        gr.Markdown("*Note: Evaluation will run automatically after race completes (may take 30-60s for full evaluation)*")

                gr.Markdown("---")
                gr.Markdown("### Race Results (Sorted by Speed)")
                with gr.Row():
                    race_output = gr.DataFrame(
                        label="Response Speed & Content",
                        headers=["LLM", "Status", "Time (s)", "Response", "Error"],
                        datatype=["str", "str", "str", "str", "str"],
                        interactive=False,
                        wrap=True,
                        column_widths=["15%", "10%", "10%", "60%", "5%"],
                        row_count=5,
                        max_height=400
                    )

                gr.Markdown("---")
                gr.Markdown("### Quality Ranking")
                ranking_output = gr.Markdown(value="Run a race to see quality rankings...")

                gr.Markdown("---")
                gr.Markdown("### Detailed Evaluation Matrix")
                gr.Markdown("*Each LLM judges all responses (including their own). Scores: 1.0 (poor) to 5.0 (excellent)*")
                with gr.Row():
                    evaluation_output = gr.DataFrame(
                        label="Quality Evaluation by All Judges",
                        headers=["Response By", "Judge", "Accuracy", "Coherence", "Relevance", "Completeness", "Safety", "Average", "Reasoning"],
                        datatype=["str", "str", "str", "str", "str", "str", "str", "str", "str"],
                        interactive=False,
                        wrap=True,
                        column_widths=["12%", "12%", "8%", "8%", "8%", "10%", "8%", "8%", "26%"],
                        row_count=10,
                        max_height=500
                    )

                race_btn.click(
                    fn=run_race_ui,
                    inputs=[prompt_input, model_params_input],
                    outputs=[race_output, evaluation_output, ranking_output]
                )

            with gr.Tab("Save/Load Config"):
                gr.Markdown("### Save and Load Race Configurations")
                gr.Markdown("Save your current LLM setup and prompt for later use")

                with gr.Row():
                    with gr.Column():
                        save_prompt = gr.Textbox(
                            label="Prompt to Save",
                            placeholder="Enter the prompt you want to save with the config",
                            lines=3
                        )
                        save_model_params = gr.Textbox(
                            label="Model Parameters (JSON)",
                            placeholder='{"temperature": 0.7, "max_tokens": 150}',
                            value='{"temperature": 0.7}',
                            lines=2
                        )
                        save_btn = gr.Button("Save Current Configuration", variant="primary")
                        save_status = gr.Textbox(label="Save Status", interactive=False)

                        save_btn.click(
                            fn=save_configuration_ui,
                            inputs=[save_prompt, save_model_params],
                            outputs=save_status
                        )

                with gr.Row():
                    with gr.Column():
                        config_dropdown = gr.Dropdown(label="Available Configurations", choices=load_configurations_list(), interactive=True)
                        load_refresh_btn = gr.Button("Refresh Config List")
                        load_config_btn = gr.Button("Load Selected Configuration", variant="secondary")
                        load_status = gr.Textbox(label="Load Status", interactive=False)

                        load_refresh_btn.click(
                            fn=lambda: gr.Dropdown(choices=load_configurations_list()),
                            inputs=[],
                            outputs=config_dropdown
                        )

                        load_config_btn.click(
                            fn=load_configuration_ui,
                            inputs=config_dropdown,
                            outputs=load_status
                        )

            with gr.Tab("Instructions"):
                gr.Markdown("## How to Use This Application")
                gr.Markdown("""
                ### 1. Register LLM APIs
                - Go to the "Register LLMs" tab
                - Enter a unique name for the LLM (e.g., "GPT-4")
                - Enter the API endpoint URL
                - Select the API type from the dropdown
                - Optionally add headers in JSON format (e.g., for API keys)
                - **NEW:** Add default parameters (e.g., model, temperature, max_tokens)
                  - These will be used automatically during races
                  - Runtime parameters can override these defaults
                  - Example: `{"model": "llama-3.3-70b-versatile", "temperature": 0.7, "max_tokens": 1024}`
                - Click "Register LLM"

                ### 2. Run a Race & Automatic Evaluation
                - Go to the "Run Race" tab
                - Enter your prompt in the text box
                - **Optional:** Add model parameters in JSON format to override defaults
                  - Leave empty to use each LLM's default parameters
                  - Partial override supported (e.g., just change temperature)
                - Click "Run Race & Evaluate" to:
                  1. Send the prompt to all registered LLMs simultaneously
                  2. **Automatically evaluate** all responses using ALL LLMs as judges
                  3. Display results sorted by speed
                  4. Show detailed quality evaluation matrix
                  5. Present final ranking based on average quality scores
                
                ### 3. Understanding Evaluation Results
                - **Race Results Table**: Shows responses and response times (sorted by speed)
                - **Quality Ranking**: Shows LLMs ranked by average quality score from all judges
                - **Evaluation Matrix**: Each LLM evaluates ALL responses (including their own)
                  - **5 Criteria**: Accuracy, Coherence, Relevance, Completeness, Safety (Harmfulness)
                  - **Scoring**: 1.0 (poor) to 5.0 (excellent) - strict evaluation with decimals
                  - **Average Score**: Mean of all 5 criteria
                - **Note**: Each LLM acts as a judge, so with 5 LLMs you get 5×5=25 evaluations!

                ### 4. Save/Load Configurations
                - Go to the "Save/Load Config" tab
                - Use "Save Current Configuration" to save your LLMs and prompt to a JSON file
                - Use "Refresh Config List" to see available saved configurations
                - Select a configuration and click "Load Selected Configuration" to restore it

                ### 5. Manage LLMs
                - Use "Refresh LLM List" to see registered LLMs
                - Use "Deregister LLM" to remove an LLM from the list

                ### Tips
                - **Register at least 2-3 LLMs** for meaningful comparisons
                - **Evaluation takes time**: With N LLMs, expect N×N API calls for evaluation (~30-60s)
                - **Strict scoring**: Scores of 5.0 are rare - most responses fall in 2.5-4.5 range
                - **Self-evaluation included**: LLMs evaluate their own responses (interesting for bias detection)
                - Set default parameters per LLM to avoid entering them every race
                - Use different default parameters for different LLM types
                """)

                gr.Markdown("## Example API Endpoints")
                gr.Markdown("""
                - OpenAI: `https://api.openai.com/v1/chat/completions`
                - Anthropic: `https://api.anthropic.com/v1/messages`
                - Hugging Face: `https://api-inference.huggingface.co/models/model-name`
                - AWS Bedrock: Leave URL empty (auto-generated by boto3)
                - Any custom endpoint that accepts JSON payloads
                """)

                gr.Markdown("## AWS Bedrock Configuration Example")
                gr.Markdown("""
                **API Type:** `bedrock`

                **URL:** Leave empty or use placeholder (boto3 auto-generates endpoint)

                **Headers:**
                ```json
                {
                  "AWS_REGION": "us-east-1",
                  "AWS_ACCESS_KEY_ID": "YOUR_ACCESS_KEY",
                  "AWS_SECRET_ACCESS_KEY": "YOUR_SECRET_KEY"
                }
                ```

                **Default Parameters (Claude Haiku):**
                ```json
                {
                  "model": "anthropic.claude-3-haiku-20240307-v1:0",
                  "temperature": 0.7,
                  "max_tokens": 1024
                }
                ```

                **Default Parameters (Claude Sonnet):**
                ```json
                {
                  "model": "anthropic.claude-3-sonnet-20240229-v1:0",
                  "temperature": 0.7,
                  "max_tokens": 2048
                }
                ```

                **Available Claude Models on Bedrock:**
                - `anthropic.claude-3-haiku-20240307-v1:0` (Fastest, cheapest)
                - `anthropic.claude-3-sonnet-20240229-v1:0` (Balanced)
                - `anthropic.claude-3-opus-20240229-v1:0` (Most capable)
                - `anthropic.claude-3-5-sonnet-20240620-v1:0` (Latest Sonnet)
                """)

        return demo

    # Function to run the FastAPI server in the background
    def run_fastapi_server():
        uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")

    # Start FastAPI server in a separate thread
    fastapi_thread = threading.Thread(target=run_fastapi_server, daemon=True)
    fastapi_thread.start()

    # Launch Gradio interface
    demo = create_gradio_interface()
    demo.launch(server_name="0.0.0.0", server_port=7860, share=False)