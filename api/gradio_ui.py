import gradio as gr
import requests
import json
from typing import List, Dict
import os

# Configuration
FASTAPI_BASE_URL = "http://localhost:8000"

def register_llm(name: str, url: str, api_type: str, headers_str: str = ""):
    """Register a new LLM with the backend"""
    try:
        # Parse headers from JSON string
        headers = {}
        if headers_str.strip():
            headers = json.loads(headers_str)

        payload = {
            "name": name,
            "url": url,
            "api_type": api_type,
            "headers": headers if headers else None
        }

        response = requests.post(f"{FASTAPI_BASE_URL}/register_llm", json=payload)
        if response.status_code == 200:
            return f"✅ Successfully registered LLM: {name}"
        else:
            error_detail = response.json().get('detail', 'Unknown error')
            return f"❌ Error: {error_detail}"
    except Exception as e:
        return f"❌ Error: {str(e)}"

def get_registered_llms():
    """Get the list of registered LLMs"""
    try:
        response = requests.get(f"{FASTAPI_BASE_URL}/registered_llms")
        if response.status_code == 200:
            llms = response.json()["llms"]
            if not llms:
                return "No LLMs registered yet"
            return "\n".join([f"• {llm['name']} ({llm['api_type']}): {llm['url']}" for llm in llms])
        else:
            return "Error fetching registered LLMs"
    except Exception as e:
        return f"Error: {str(e)}"

def run_race(prompt: str, model_params_str: str = "", progress=gr.Progress()):
    """Run the race between all registered LLMs"""
    try:
        # Parse model parameters from JSON string
        model_params = {}
        if model_params_str.strip():
            model_params = json.loads(model_params_str)
        
        payload = {
            "prompt": prompt,
            "model_params": model_params if model_params_str.strip() else {}
        }
        
        progress(0.1, desc="Sending request to all registered LLMs...")
        response = requests.post(f"{FASTAPI_BASE_URL}/race", json=payload)
        
        if response.status_code == 200:
            results = response.json()["results"]
            
            # Sort results by response time for easier comparison
            sorted_results = []
            for result in results:
                if isinstance(result, dict):
                    sorted_results.append({
                        "LLM": result.get("name", "Unknown"),
                        "Response": result.get("response", "No response")[:500] + "..." if len(result.get("response", "")) > 500 else result.get("response", "No response"),
                        "Response Time (s)": f"{result.get('response_time', 0):.2f}",
                        "Status": "❌ Error" if result.get("error") else "✅ Success",
                        "Error": result.get("error", "")
                    })
                else:
                    sorted_results.append({
                        "LLM": getattr(result, 'name', 'Unknown'),
                        "Response": getattr(result, 'response', 'No response')[:500] + "..." if len(getattr(result, 'response', '')) > 500 else getattr(result, 'response', 'No response'),
                        "Response Time (s)": f"{getattr(result, 'response_time', 0):.2f}",
                        "Status": "❌ Error" if getattr(result, 'error', None) else "✅ Success",
                        "Error": getattr(result, 'error', '')
                    })
            
            # Sort by response time (fastest first)
            sorted_results.sort(key=lambda x: float(x["Response Time (s)"]) if x["Status"] == "✅ Success" else float('inf'))
            
            return sorted_results
        else:
            error_detail = response.json().get('detail', 'Unknown error')
            return [{"LLM": "System Error", "Response": error_detail, "Response Time (s)": "0.00", "Status": "❌ Error", "Error": error_detail}]
    except Exception as e:
        return [{"LLM": "System Error", "Response": str(e), "Response Time (s)": "0.00", "Status": "❌ Error", "Error": str(e)}]

def deregister_llm(name: str):
    """Remove a registered LLM"""
    try:
        response = requests.delete(f"{FASTAPI_BASE_URL}/deregister_llm/{name}")
        if response.status_code == 200:
            return f"✅ Successfully deregistered LLM: {name}"
        else:
            error_detail = response.json().get('detail', 'Unknown error')
            return f"❌ Error: {error_detail}"
    except Exception as e:
        return f"❌ Error: {str(e)}"

def save_configuration(prompt: str, model_params_str: str = ""):
    """Save the current race configuration"""
    try:
        # Get current registered LLMs
        llms_response = requests.get(f"{FASTAPI_BASE_URL}/registered_llms")
        if llms_response.status_code != 200:
            return f"❌ Error getting LLMs: {llms_response.json().get('detail', 'Unknown error')}"
        
        llms = llms_response.json()["llms"]
        
        # Parse model parameters
        model_params = {}
        if model_params_str.strip():
            model_params = json.loads(model_params_str)
        
        payload = {
            "llms": llms,
            "prompt": prompt,
            "model_params": model_params if model_params_str.strip() else None
        }
        
        response = requests.post(f"{FASTAPI_BASE_URL}/save_configuration", json=payload)
        if response.status_code == 200:
            return f"✅ Configuration saved: {response.json()['filename']}"
        else:
            return f"❌ Error: {response.json().get('detail', 'Unknown error')}"
    except Exception as e:
        return f"❌ Error: {str(e)}"

def load_configurations_list():
    """Load the list of available configurations"""
    try:
        response = requests.get(f"{FASTAPI_BASE_URL}/list_configurations")
        if response.status_code == 200:
            files = response.json()["files"]
            return gr.Dropdown(choices=files, value=files[0] if files else "")
        else:
            return gr.Dropdown(choices=[], value="")
    except Exception:
        return gr.Dropdown(choices=[], value="")

def load_configuration(selected_file: str):
    """Load a specific configuration"""
    try:
        if not selected_file:
            return "Please select a configuration file to load"
            
        response = requests.get(f"{FASTAPI_BASE_URL}/load_configuration/{selected_file}")
        if response.status_code == 200:
            data = response.json()
            return f"✅ Loaded configuration: {selected_file}\\nLLMs: {len(data['llms'])}\\nSaved at: {data.get('saved_at', 'N/A')}"
        else:
            return f"❌ Error: {response.json().get('detail', 'Unknown error')}"
    except Exception as e:
        return f"❌ Error: {str(e)}"

# Create Gradio interface
with gr.Blocks(title="LLM Race Application", theme=gr.themes.Soft()) as demo:
    gr.Markdown("# 🏁 LLM Race Application")
    gr.Markdown("Compare multiple LLM APIs for quality and speed")
    
    with gr.Tab("Register LLMs"):
        gr.Markdown("### Register New LLM API")
        with gr.Row():
            with gr.Column():
                name_input = gr.Textbox(label="LLM Name", placeholder="e.g., GPT-4, Claude-3")
                url_input = gr.Textbox(label="API Endpoint URL", placeholder="e.g., https://api.openai.com/v1/chat/completions")
                api_type_input = gr.Dropdown(
                    label="API Type",
                    choices=["openai", "openrouter", "apilogy", "claude", "gemini"],
                    value="openai",
                    interactive=True
                )
                headers_input = gr.Textbox(
                    label="Headers (JSON format, optional)",
                    placeholder='{"Authorization": "Bearer YOUR_API_KEY", "Content-Type": "application/json"}',
                    lines=4
                )
                register_btn = gr.Button("Register LLM", variant="primary")
                register_output = gr.Textbox(label="Status", interactive=False)

                register_btn.click(
                    fn=register_llm,
                    inputs=[name_input, url_input, api_type_input, headers_input],
                    outputs=register_output
                )
        
        gr.Markdown("### Manage Registered LLMs")
        with gr.Row():
            with gr.Column():
                llm_list_output = gr.Textbox(label="Registered LLMs", interactive=False, lines=5)
                refresh_btn = gr.Button("Refresh LLM List")
                
                refresh_btn.click(
                    fn=get_registered_llms,
                    inputs=[],
                    outputs=llm_list_output
                )
            
            with gr.Column():
                deregister_name = gr.Textbox(label="LLM Name to Remove", placeholder="Enter name to deregister")
                deregister_btn = gr.Button("Deregister LLM", variant="stop")
                deregister_result = gr.Textbox(label="Deregister Status", interactive=False)
                
                deregister_btn.click(
                    fn=deregister_llm,
                    inputs=[deregister_name],
                    outputs=[deregister_result]
                )
    
    with gr.Tab("Run Race"):
        gr.Markdown("### Race Multiple LLMs")
        gr.Markdown("Send the same prompt to all registered LLMs and compare responses & speed")
        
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
                race_btn = gr.Button("Run Race!", variant="primary")
        
        with gr.Row():
            race_output = gr.DataFrame(
                label="Race Results (Sorted by Speed)",
                headers=["LLM", "Status", "Response Time (s)", "Response", "Error"],
                datatype=["str", "str", "str", "str", "str"],
                interactive=False,
                wrap=True
            )
        
        race_btn.click(
            fn=run_race,
            inputs=[prompt_input, model_params_input],
            outputs=race_output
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
                    fn=save_configuration,
                    inputs=[save_prompt, save_model_params],
                    outputs=save_status
                )
        
        with gr.Row():
            with gr.Column():
                config_list = gr.Dropdown(label="Available Configurations", choices=[], interactive=True)
                load_list_btn = gr.Button("Refresh Config List")
                load_config_btn = gr.Button("Load Selected Configuration", variant="secondary")
                load_status = gr.Textbox(label="Load Status", interactive=False)
                
                load_list_btn.click(
                    fn=load_configurations_list,
                    inputs=[],
                    outputs=config_list
                )
                
                load_config_btn.click(
                    fn=load_configuration,
                    inputs=config_list,
                    outputs=load_status
                )
    
    with gr.Tab("Instructions"):
        gr.Markdown("## How to Use This Application")
        gr.Markdown("""
        ### 1. Register LLM APIs
        - Go to the "Register LLMs" tab
        - Enter a unique name for the LLM (e.g., "GPT-4")
        - Enter the API endpoint URL
        - Optionally add headers in JSON format (e.g., for API keys)
        - Click "Register LLM"
        
        ### 2. Run a Race
        - Go to the "Run Race" tab
        - Enter your prompt in the text box
        - Optionally add model parameters in JSON format
        - Click "Run Race!" to send the prompt to all registered LLMs
        - Compare responses and response times in the results table
        
        ### 3. Save/Load Configurations
        - Go to the "Save/Load Config" tab
        - Use "Save Current Configuration" to save your LLMs and prompt to a JSON file
        - Use "Refresh Config List" to see available saved configurations
        - Select a configuration and click "Load Selected Configuration" to restore it
        
        ### 4. Manage LLMs
        - Use "Refresh LLM List" to see registered LLMs
        - Use "Deregister LLM" to remove an LLM from the list
        """)
        
        gr.Markdown("## Example API Endpoints")
        gr.Markdown("""
        - OpenAI: `https://api.openai.com/v1/chat/completions`
        - Anthropic: `https://api.anthropic.com/v1/messages`
        - Hugging Face: `https://api-inference.huggingface.co/models/model-name`
        - Any custom endpoint that accepts JSON payloads
        """)

if __name__ == "__main__":
    demo.launch(server_name="0.0.0.0", server_port=7860, share=False)