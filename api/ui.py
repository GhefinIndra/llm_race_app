import gradio as gr
import requests
import json
from datetime import datetime

# Define the base URL for your FastAPI app (adjust as needed)
BASE_URL = "http://localhost:8000"

def register_llm(name, url, headers_json):
    """Register a new LLM with the backend"""
    try:
        # Parse headers from JSON string
        headers = json.loads(headers_json) if headers_json.strip() else {}
        
        payload = {
            "name": name,
            "url": url,
            "headers": headers
        }
        
        response = requests.post(f"{BASE_URL}/register_llm", json=payload)
        if response.status_code == 200:
            return f"Successfully registered LLM: {name}"
        else:
            return f"Error: {response.json().get('detail', 'Unknown error')}"
    except Exception as e:
        return f"Error: {str(e)}"

def get_registered_llms():
    """Get the list of registered LLMs"""
    try:
        response = requests.get(f"{BASE_URL}/registered_llms")
        if response.status_code == 200:
            llms = response.json()["llms"]
            return "\n".join([f"{llm['name']}: {llm['url']}" for llm in llms])
        else:
            return "Error fetching LLMs"
    except Exception as e:
        return f"Error: {str(e)}"

def run_race(prompt, model_params_json):
    """Run the race between all registered LLMs"""
    try:
        # Parse model parameters from JSON string
        model_params = json.loads(model_params_json) if model_params_json.strip() else {}
        
        payload = {
            "prompt": prompt,
            "model_params": model_params
        }
        
        response = requests.post(f"{BASE_URL}/race", json=payload)
        if response.status_code == 200:
            results = response.json()["results"]
            
            # Format results for display
            formatted_results = []
            for result in results:
                if isinstance(result, dict) and "error" in result and result["error"]:
                    formatted_results.append({
                        "LLM": result["name"],
                        "Response": f"Error: {result['error']}",
                        "Response Time (s)": f"{result['response_time']:.2f}",
                        "Status": "❌ Error"
                    })
                else:
                    # Handle potential pydantic model objects
                    name = result.get("name", "Unknown") if isinstance(result, dict) else getattr(result, 'name', 'Unknown')
                    response_text = result.get("response", "No response") if isinstance(result, dict) else getattr(result, 'response', 'No response')
                    response_time = result.get("response_time", 0) if isinstance(result, dict) else getattr(result, 'response_time', 0)
                    
                    formatted_results.append({
                        "LLM": name,
                        "Response": response_text,
                        "Response Time (s)": f"{response_time:.2f}",
                        "Status": "✅ Success"
                    })
            
            return formatted_results
        else:
            return [{"LLM": "Error", "Response": response.json().get('detail', 'Unknown error'), "Response Time (s)": "0", "Status": "❌ Error"}]
    except Exception as e:
        return [{"LLM": "Error", "Response": str(e), "Response Time (s)": "0", "Status": "❌ Error"}]

def deregister_llm(name):
    """Remove a registered LLM"""
    try:
        response = requests.delete(f"{BASE_URL}/deregister_llm/{name}")
        if response.status_code == 200:
            return f"Successfully deregistered LLM: {name}"
        else:
            return f"Error: {response.json().get('detail', 'Unknown error')}"
    except Exception as e:
        return f"Error: {str(e)}"

# Create the Gradio interface
with gr.Blocks(title="LLM Race Application") as demo:
    gr.Markdown("# 🏁 LLM Race Application")
    gr.Markdown("Compare multiple LLM APIs for quality and speed")
    
    with gr.Tab("Register LLMs"):
        gr.Markdown("### Register new LLM APIs")
        with gr.Row():
            with gr.Column():
                name_input = gr.Textbox(label="LLM Name", placeholder="e.g., GPT-4, Claude-3")
                url_input = gr.Textbox(label="API Endpoint URL", placeholder="e.g., https://api.openai.com/v1/chat/completions")
                headers_input = gr.Textbox(
                    label="Headers (JSON format, optional)", 
                    placeholder='{"Authorization": "Bearer ...", "Custom-Header": "value"}',
                    lines=3
                )
                register_btn = gr.Button("Register LLM")
                register_output = gr.Textbox(label="Status", interactive=False)
                
                register_btn.click(
                    fn=register_llm,
                    inputs=[name_input, url_input, headers_input],
                    outputs=register_output
                )
            
            with gr.Column():
                llm_list_output = gr.Textbox(label="Registered LLMs", interactive=False)
                refresh_btn = gr.Button("Refresh LLM List")
                
                refresh_btn.click(
                    fn=get_registered_llms,
                    inputs=[],
                    outputs=llm_list_output
                )
                
                with gr.Row():
                    deregister_name = gr.Textbox(label="LLM Name to Remove", placeholder="Enter name to deregister")
                    deregister_btn = gr.Button("Deregister LLM")
                
                deregister_result = gr.Textbox(label="Deregister Status", interactive=False)
                
                deregister_btn.click(
                    fn=deregister_llm,
                    inputs=[deregister_name],
                    outputs=[deregister_result]
                )
    
    with gr.Tab("Run Race"):
        gr.Markdown("### Run Race Between Registered LLMs")
        with gr.Row():
            with gr.Column():
                prompt_input = gr.Textbox(
                    label="Prompt",
                    placeholder="Enter your prompt here...",
                    lines=5
                )
                model_params_input = gr.Textbox(
                    label="Model Parameters (JSON format, optional)",
                    placeholder='{"temperature": 0.7, "max_tokens": 150}',
                    lines=3
                )
                race_btn = gr.Button("Run Race!")
            
            with gr.Column():
                race_output = gr.DataFrame(
                    label="Results",
                    headers=["LLM", "Response", "Response Time (s)", "Status"],
                    datatype=["str", "str", "str", "str"],
                    interactive=False
                )
        
        race_btn.click(
            fn=run_race,
            inputs=[prompt_input, model_params_input],
            outputs=race_output
        )
    
    gr.Markdown("### Notes")
    gr.Markdown("""
    - Register your LLM APIs first using the 'Register LLMs' tab
    - Each LLM should have a unique name and a valid API endpoint
    - The race sends the same prompt to all registered LLMs simultaneously
    - Results show the response from each LLM along with response time
    """)

if __name__ == "__main__":
    demo.launch(server_name="0.0.0.0", server_port=7860, share=True)