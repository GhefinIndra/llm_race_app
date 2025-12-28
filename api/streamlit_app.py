import streamlit as st
import requests
import json
import time
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from typing import Dict, List, Optional

# Page Configuration
st.set_page_config(
    page_title="LLM Race Dashboard",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Professional Dark Theme CSS
st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

    :root {
        --primary: #3b82f6;
        --primary-dark: #2563eb;
        --secondary: #8b5cf6;
        --bg-dark: #0f172a;
        --bg-card: #1e293b;
        --bg-elevated: #334155;
        --text-primary: #f8fafc;
        --text-secondary: #cbd5e1;
        --text-muted: #94a3b8;
        --border: #334155;
        --success: #10b981;
        --error: #ef4444;
        --warning: #f59e0b;
    }

    * {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .stApp {
        background-color: var(--bg-dark);
        color: var(--text-primary);
    }

    .main {
        padding: 2rem;
    }

    .main .block-container {
        max-width: 1600px;
        padding-top: 2rem;
    }

    h1, h2, h3, h4 {
        color: var(--text-primary) !important;
        font-weight: 600 !important;
        letter-spacing: -0.02em;
    }

    h1 {
        font-size: 2.5rem !important;
        margin-bottom: 0.5rem !important;
    }

    h2 {
        font-size: 1.875rem !important;
        margin-bottom: 1rem !important;
    }

    h3 {
        font-size: 1.5rem !important;
    }

    p, label, div {
        color: var(--text-secondary) !important;
    }

    /* Sidebar */
    section[data-testid="stSidebar"] {
        background-color: #111827;
        border-right: 1px solid var(--border);
    }

    section[data-testid="stSidebar"] h1 {
        font-size: 1.5rem !important;
    }

    /* Metrics */
    div[data-testid="stMetric"] {
        background-color: var(--bg-card);
        padding: 1.25rem;
        border-radius: 0.75rem;
        border: 1px solid var(--border);
    }

    div[data-testid="stMetricValue"] {
        color: var(--text-primary) !important;
        font-size: 2rem !important;
        font-weight: 700 !important;
    }

    div[data-testid="stMetricLabel"] {
        color: var(--text-muted) !important;
        font-size: 0.875rem !important;
        font-weight: 600 !important;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    /* Buttons */
    .stButton button {
        border-radius: 0.5rem !important;
        font-weight: 600 !important;
        padding: 0.625rem 1.25rem !important;
        transition: all 0.2s ease !important;
        border: none !important;
    }

    .stButton button[kind="primary"] {
        background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%) !important;
        color: white !important;
        box-shadow: 0 4px 14px rgba(59, 130, 246, 0.4) !important;
    }

    .stButton button[kind="primary"]:hover {
        transform: translateY(-2px) !important;
        box-shadow: 0 6px 20px rgba(59, 130, 246, 0.5) !important;
    }

    .stButton button[kind="secondary"] {
        background-color: var(--bg-elevated) !important;
        color: var(--text-secondary) !important;
        border: 1px solid var(--border) !important;
    }

    .stButton button[kind="secondary"]:hover {
        background-color: #475569 !important;
    }

    /* Input Fields */
    .stTextInput input, .stTextArea textarea {
        background-color: var(--bg-card) !important;
        border: 1px solid var(--border) !important;
        border-radius: 0.5rem !important;
        color: var(--text-primary) !important;
        padding: 0.75rem !important;
    }

    .stSelectbox > div > div {
        background-color: var(--bg-card) !important;
        border: 1px solid var(--border) !important;
        border-radius: 0.5rem !important;
    }

    .stSelectbox * {
        color: #f8fafc !important;
    }

    .stTextInput input:focus, .stTextArea textarea:focus {
        border-color: var(--primary) !important;
        box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1) !important;
    }

    .stTextInput label, .stTextArea label, .stSelectbox label {
        color: var(--text-primary) !important;
        font-weight: 600 !important;
        font-size: 0.875rem !important;
        margin-bottom: 0.5rem !important;
    }

    /* Tabs */
    .stTabs [data-baseweb="tab-list"] {
        gap: 0.5rem;
        border-bottom: 1px solid var(--border);
    }

    .stTabs [data-baseweb="tab"] {
        height: 3rem;
        padding: 0 1.5rem;
        background-color: transparent;
        border: none;
        color: var(--text-muted);
        font-weight: 500;
    }

    .stTabs [data-baseweb="tab"]:hover {
        color: var(--text-secondary);
        background-color: rgba(59, 130, 246, 0.05);
    }

    .stTabs [aria-selected="true"] {
        color: var(--primary) !important;
        border-bottom: 2px solid var(--primary) !important;
        background-color: transparent !important;
    }

    /* Cards */
    .css-card {
        background-color: var(--bg-card);
        border: 1px solid var(--border);
        border-radius: 0.75rem;
        padding: 1.5rem;
        margin-bottom: 1rem;
        transition: all 0.2s ease;
    }

    .css-card:hover {
        border-color: var(--primary);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }

    /* Status Badge */
    .status-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.375rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.875rem;
        font-weight: 500;
        gap: 0.5rem;
    }

    .status-online {
        background-color: rgba(16, 185, 129, 0.1);
        color: #34d399;
        border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .status-offline {
        background-color: rgba(239, 68, 68, 0.1);
        color: #f87171;
        border: 1px solid rgba(239, 68, 68, 0.3);
    }

    .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
    }

    .status-dot.online {
        background-color: #10b981;
        box-shadow: 0 0 8px rgba(16, 185, 129, 0.6);
    }

    .status-dot.offline {
        background-color: #ef4444;
        box-shadow: 0 0 8px rgba(239, 68, 68, 0.6);
    }

    /* Expanders */
    .streamlit-expanderHeader {
        background-color: var(--bg-card) !important;
        border: 1px solid var(--border) !important;
        border-radius: 0.5rem !important;
        color: var(--text-primary) !important;
        font-weight: 500 !important;
    }

    .streamlit-expanderHeader:hover {
        border-color: var(--primary) !important;
    }

    .streamlit-expanderContent {
        background-color: var(--bg-card) !important;
        border: 1px solid var(--border) !important;
        border-top: none !important;
    }

    /* Dataframes */
    .dataframe {
        border: 1px solid var(--border) !important;
        border-radius: 0.5rem !important;
    }

    .dataframe thead th {
        background-color: var(--bg-card) !important;
        color: var(--text-muted) !important;
        font-weight: 600 !important;
        text-transform: uppercase;
        font-size: 0.75rem !important;
        letter-spacing: 0.05em;
    }

    .dataframe tbody td {
        color: var(--text-secondary) !important;
        border-color: var(--border) !important;
    }

    .dataframe tbody tr:hover {
        background-color: var(--bg-card) !important;
    }

    /* Alerts */
    .stSuccess {
        background-color: rgba(16, 185, 129, 0.1) !important;
        border-left: 4px solid var(--success) !important;
        border-radius: 0.5rem !important;
        color: #6ee7b7 !important;
    }

    .stError {
        background-color: rgba(239, 68, 68, 0.1) !important;
        border-left: 4px solid var(--error) !important;
        border-radius: 0.5rem !important;
        color: #fca5a5 !important;
    }

    .stWarning {
        background-color: rgba(245, 158, 11, 0.1) !important;
        border-left: 4px solid var(--warning) !important;
        border-radius: 0.5rem !important;
        color: #fcd34d !important;
    }

    .stInfo {
        background-color: rgba(59, 130, 246, 0.1) !important;
        border-left: 4px solid var(--primary) !important;
        border-radius: 0.5rem !important;
        color: #93c5fd !important;
    }

    /* Divider */
    hr {
        border-color: var(--border) !important;
        margin: 2rem 0 !important;
    }

    /* Code blocks */
    code {
        background-color: var(--bg-card) !important;
        color: #93c5fd !important;
        padding: 0.25rem 0.5rem !important;
        border-radius: 0.375rem !important;
        font-size: 0.875rem !important;
    }
</style>
""", unsafe_allow_html=True)

# API Configuration
API_BASE_URL = "http://localhost:8000"

# Session State
if 'registered_llms' not in st.session_state:
    st.session_state.registered_llms = []
if 'race_results' not in st.session_state:
    st.session_state.race_results = None
if 'evaluation_results' not in st.session_state:
    st.session_state.evaluation_results = None
if 'api_connected' not in st.session_state:
    st.session_state.api_connected = False

# API Functions
def check_api_connection():
    try:
        response = requests.get(f"{API_BASE_URL}/", timeout=2)
        st.session_state.api_connected = (response.status_code == 200)
        return st.session_state.api_connected
    except:
        st.session_state.api_connected = False
        return False

def fetch_registered_llms():
    try:
        response = requests.get(f"{API_BASE_URL}/registered_llms", timeout=5)
        if response.status_code == 200:
            st.session_state.registered_llms = response.json().get('llms', [])
            return True
        return False
    except:
        return False

def register_llm(name, url, api_type, headers, default_params):
    try:
        payload = {
            "name": name,
            "url": url,
            "api_type": api_type,
            "headers": headers,
            "default_params": default_params
        }
        response = requests.post(f"{API_BASE_URL}/register_llm", json=payload, timeout=10)
        if response.status_code == 200:
            fetch_registered_llms()
            return True, "LLM registered successfully"
        return False, response.json().get('detail', 'Registration failed')
    except Exception as e:
        return False, str(e)

def deregister_llm(name):
    try:
        response = requests.delete(f"{API_BASE_URL}/deregister_llm/{name}", timeout=10)
        if response.status_code == 200:
            fetch_registered_llms()
            return True, "LLM deregistered successfully"
        return False, response.json().get('detail', 'Failed')
    except Exception as e:
        return False, str(e)

def run_race(prompt, model_params):
    try:
        payload = {"prompt": prompt, "model_params": model_params}
        response = requests.post(f"{API_BASE_URL}/race", json=payload, timeout=300)
        if response.status_code == 200:
            data = response.json()
            st.session_state.race_results = data.get('results', [])
            st.session_state.evaluation_results = data.get('evaluation', None)
            return True, "Race completed successfully"
        return False, response.json().get('detail', 'Race failed')
    except Exception as e:
        return False, str(e)

def save_configuration(config_data):
    try:
        response = requests.post(f"{API_BASE_URL}/save_configuration", json=config_data, timeout=10)
        if response.status_code == 200:
            return True, response.json().get('filename', 'Configuration saved')
        return False, response.json().get('detail', 'Save failed')
    except Exception as e:
        return False, str(e)

def list_configurations():
    try:
        response = requests.get(f"{API_BASE_URL}/list_configurations", timeout=5)
        if response.status_code == 200:
            return True, response.json().get('configurations', [])
        return False, []
    except:
        return False, []

def load_configuration(filename):
    try:
        response = requests.get(f"{API_BASE_URL}/load_configuration/{filename}", timeout=10)
        if response.status_code == 200:
            return True, response.json()
        return False, None
    except Exception as e:
        return False, None

# Header
col_header1, col_header2 = st.columns([3, 1])

with col_header1:
    st.title("LLM Race Dashboard")
    st.caption("Compare multiple LLM APIs for speed, quality, and performance")

with col_header2:
    check_api_connection()
    if st.session_state.api_connected:
        st.markdown(
            '<div class="status-badge status-online">'
            '<span class="status-dot online"></span>API Connected'
            '</div>',
            unsafe_allow_html=True
        )
    else:
        st.markdown(
            '<div class="status-badge status-offline">'
            '<span class="status-dot offline"></span>API Offline'
            '</div>',
            unsafe_allow_html=True
        )

st.markdown("---")

# Sidebar
with st.sidebar:
    st.markdown("## System Control")
    st.markdown("")

    if st.session_state.api_connected:
        st.markdown(
            '<div class="status-badge status-online">'
            '<span class="status-dot online"></span>Server Online'
            '</div>',
            unsafe_allow_html=True
        )
        st.caption("Port 8000")
    else:
        st.markdown(
            '<div class="status-badge status-offline">'
            '<span class="status-dot offline"></span>Server Offline'
            '</div>',
            unsafe_allow_html=True
        )
        st.code("python main.py", language="bash")

    st.markdown("---")

    if st.button("Refresh Data", use_container_width=True):
        with st.spinner("Refreshing..."):
            if check_api_connection() and fetch_registered_llms():
                st.success("Data refreshed")
            else:
                st.error("Failed to refresh")

    st.markdown("---")

    if st.session_state.api_connected:
        fetch_registered_llms()
        st.metric("REGISTERED LLMS", len(st.session_state.registered_llms))

        if st.session_state.race_results:
            successful = sum(1 for r in st.session_state.race_results if not r.get('error'))
            st.metric("LAST RACE SUCCESS", f"{successful}/{len(st.session_state.race_results)}")

    st.markdown("---")

    with st.expander("Quick Guide", expanded=False):
        st.markdown("""
        **Getting Started**

        1. Register LLMs in the configuration tab
        2. Run a race with your prompt
        3. View results and analytics
        4. Save/load configurations

        **Supported APIs**
        - OpenAI
        - Claude (Anthropic)
        - Gemini
        - AWS Bedrock
        - OpenRouter
        - Apilogy
        """)

    st.markdown("---")
    st.caption("Version 2.1.0")

# Main Tabs
tab1, tab2, tab3, tab4, tab5 = st.tabs([
    "Configuration",
    "Run Race",
    "Results",
    "Analytics",
    "Saved Configs"
])

# TAB 1: Configuration
with tab1:
    st.header("Model Configuration")
    st.markdown("")

    if not st.session_state.api_connected:
        st.error("API server is offline. Start the backend first.")
        st.code("python main.py", language="bash")
        st.stop()

    col_config1, col_config2 = st.columns([1, 1], gap="large")

    with col_config1:
        st.subheader("Register New LLM")
        st.markdown("")

        llm_name = st.text_input(
            "Model Name",
            placeholder="e.g., GPT-4 Production",
            help="Unique identifier for this LLM"
        )

        api_type = st.selectbox(
            "API Protocol",
            ["openai", "openrouter", "apilogy", "claude", "gemini", "bedrock"],
            index=0,
            help="Select the API format"
        )

        llm_url = ""
        if api_type != "bedrock":
            llm_url = st.text_input(
                "Endpoint URL",
                placeholder="https://api.example.com/v1/chat/completions",
                help="Full API endpoint URL"
            )
        else:
            st.info("AWS Bedrock uses SDK credentials from environment variables")

        with st.expander("Advanced Configuration", expanded=False):
            headers_text = st.text_area(
                "Headers (JSON)",
                placeholder='{"Authorization": "Bearer YOUR_API_KEY"}',
                height=120,
                help="Authentication headers in JSON format"
            )

            params_text = st.text_area(
                "Default Parameters (JSON)",
                placeholder='{"model": "gpt-4", "temperature": 0.7, "max_tokens": 1024}',
                height=120,
                help="Default model parameters in JSON format"
            )

        st.markdown("")

        if st.button("Register Model", type="primary", use_container_width=True):
            if not llm_name or not llm_name.strip():
                st.error("Model name is required")
            elif api_type != "bedrock" and (not llm_url or not llm_url.strip()):
                st.error("API URL is required for non-Bedrock APIs")
            else:
                headers = None
                default_params = None

                try:
                    if headers_text and headers_text.strip():
                        headers = json.loads(headers_text)
                except json.JSONDecodeError as e:
                    st.error(f"Invalid JSON in Headers: {str(e)}")
                    st.stop()

                try:
                    if params_text and params_text.strip():
                        default_params = json.loads(params_text)
                except json.JSONDecodeError as e:
                    st.error(f"Invalid JSON in Parameters: {str(e)}")
                    st.stop()

                with st.spinner("Registering..."):
                    success, message = register_llm(llm_name, llm_url, api_type, headers, default_params)
                    if success:
                        st.success(message)
                        time.sleep(1)
                        st.rerun()
                    else:
                        st.error(message)

    with col_config2:
        st.subheader("Active Registry")
        st.markdown("")

        if len(st.session_state.registered_llms) == 0:
            st.info("No LLMs registered yet")
        else:
            for idx, llm in enumerate(st.session_state.registered_llms):
                with st.container():
                    st.markdown(f'<div class="css-card">', unsafe_allow_html=True)

                    col_llm1, col_llm2 = st.columns([4, 1])

                    with col_llm1:
                        st.markdown(f"**{llm['name']}**")
                        st.caption(f"Protocol: {llm['api_type'].upper()}")

                        if llm.get('url'):
                            st.caption(f"Endpoint: {llm['url'][:50]}...")

                        info_items = []
                        if llm.get('headers'):
                            info_items.append("Auth configured")
                        if llm.get('default_params'):
                            info_items.append("Custom params")

                        if info_items:
                            st.caption(" | ".join(info_items))

                    with col_llm2:
                        if st.button("Delete", key=f"del_{idx}", use_container_width=True):
                            with st.spinner("Deleting..."):
                                success, message = deregister_llm(llm['name'])
                                if success:
                                    st.success(message)
                                    time.sleep(0.5)
                                    st.rerun()
                                else:
                                    st.error(message)

                    st.markdown('</div>', unsafe_allow_html=True)

# TAB 2: Run Race
with tab2:
    st.header("Race Arena")
    st.markdown("")

    if not st.session_state.api_connected:
        st.error("API server is offline")
        st.code("python main.py", language="bash")
        st.stop()

    if len(st.session_state.registered_llms) == 0:
        st.warning("No LLMs registered")
        st.info("Configure LLMs in the Configuration tab first")
        st.stop()

    st.subheader("Race Participants")
    st.markdown("")

    cols = st.columns(min(len(st.session_state.registered_llms), 4))
    for idx, llm in enumerate(st.session_state.registered_llms):
        with cols[idx % 4]:
            st.metric(
                label=llm['name'][:20],
                value=llm['api_type'].upper(),
                delta="Ready"
            )

    st.markdown("---")

    col_race1, col_race2 = st.columns([3, 1], gap="large")

    with col_race1:
        st.subheader("Prompt Configuration")
        st.markdown("")

        prompt = st.text_area(
            "Enter Prompt",
            placeholder="Example: Explain quantum computing in simple terms",
            height=250,
            help="This prompt will be sent to all registered LLMs"
        )

    with col_race2:
        st.subheader("Runtime Parameters")
        st.markdown("")

        use_params = st.checkbox("Override default parameters")

        if use_params:
            model_params_text = st.text_area(
                "Parameters (JSON)",
                placeholder='{"temperature": 0.8, "max_tokens": 2048}',
                height=200,
                help="Override default parameters for this race"
            )
        else:
            model_params_text = ""
            st.info("Using default parameters from each LLM configuration")

    st.markdown("")

    if st.button("Start Race", type="primary", use_container_width=True):
        if not prompt or not prompt.strip():
            st.error("Please enter a prompt")
        else:
            model_params = None
            if use_params and model_params_text and model_params_text.strip():
                try:
                    model_params = json.loads(model_params_text)
                except json.JSONDecodeError as e:
                    st.error(f"Invalid JSON in Parameters: {str(e)}")
                    st.stop()

            with st.status("Race in progress...", expanded=True) as status:
                st.write("Initializing connections...")
                time.sleep(0.3)

                st.write("Dispatching prompts to all LLMs...")
                time.sleep(0.3)

                success, message = run_race(prompt, model_params)

                if success:
                    st.write("Collecting responses...")
                    time.sleep(0.3)
                    st.write("Running quality evaluation...")
                    time.sleep(0.3)
                    status.update(label="Race Complete", state="complete", expanded=False)
                    st.success(message)
                else:
                    status.update(label="Race Failed", state="error")
                    st.error(message)

# TAB 3: Results
with tab3:
    st.header("Race Results")
    st.markdown("")

    if st.session_state.race_results is None:
        st.info("Run a race first to see results")
    else:
        results = st.session_state.race_results

        st.subheader("Performance Summary")
        st.markdown("")

        successful_results = [r for r in results if r.get('error') is None]
        total_llms = len(results)
        successful_llms = len(successful_results)

        if successful_results:
            fastest_result = min(successful_results, key=lambda x: x['response_time'])
            slowest_result = max(successful_results, key=lambda x: x['response_time'])
            avg_time = sum(r['response_time'] for r in successful_results) / len(successful_results)

        col_m1, col_m2, col_m3, col_m4, col_m5 = st.columns(5)

        with col_m1:
            st.metric("TOTAL LLMS", total_llms)

        with col_m2:
            success_rate = (successful_llms/total_llms*100) if total_llms > 0 else 0
            st.metric("SUCCESSFUL", successful_llms, delta=f"{success_rate:.0f}%")

        with col_m3:
            if successful_results:
                st.metric(
                    "FASTEST",
                    fastest_result['name'][:15],
                    delta=f"{fastest_result['response_time']:.2f}s"
                )

        with col_m4:
            if successful_results:
                st.metric(
                    "SLOWEST",
                    slowest_result['name'][:15],
                    delta=f"{slowest_result['response_time']:.2f}s"
                )

        with col_m5:
            if successful_results:
                st.metric("AVG TIME", f"{avg_time:.2f}s")

        st.markdown("---")

        if successful_results:
            st.subheader("Speed Comparison")
            st.markdown("")

            chart_data = pd.DataFrame([
                {
                    'LLM': r['name'],
                    'Response Time (s)': r['response_time'],
                    'Status': 'Success' if not r.get('error') else 'Error'
                }
                for r in results
            ])

            chart_data = chart_data.sort_values('Response Time (s)')

            fig = px.bar(
                chart_data,
                x='Response Time (s)',
                y='LLM',
                orientation='h',
                color='Response Time (s)',
                color_continuous_scale='Blues',
                title='Response Time Comparison',
                text='Response Time (s)'
            )

            fig.update_traces(texttemplate='%{text:.2f}s', textposition='outside')

            fig.update_layout(
                showlegend=False,
                height=max(400, len(results) * 70),
                yaxis={'categoryorder': 'total ascending'},
                font=dict(size=14, color='#cbd5e1'),
                plot_bgcolor='#0f172a',
                paper_bgcolor='#0f172a',
            )

            st.plotly_chart(fig, use_container_width=True)

        st.markdown("---")

        st.subheader("Detailed Results")
        st.markdown("")

        sorted_results = sorted(results, key=lambda x: x['response_time'])

        for idx, result in enumerate(sorted_results):
            rank = idx + 1
            is_error = result.get('error') is not None

            col_h1, col_h2, col_h3 = st.columns([3, 1, 1])

            with col_h1:
                st.markdown(f"### Rank {rank}: {result['name']}")

            with col_h2:
                st.metric("TIME", f"{result['response_time']:.3f}s")

            with col_h3:
                st.metric("STATUS", "Error" if is_error else "Success")

            if is_error:
                st.error(f"Error: {result['error']}")
            else:
                with st.expander("View Full Response", expanded=(rank <= 2)):
                    st.markdown(result['response'])

            st.markdown("---")

# TAB 4: Analytics
with tab4:
    st.header("Quality Analytics")
    st.markdown("")

    if st.session_state.evaluation_results is None:
        st.info("Run a race first to see evaluation analytics")
    else:
        eval_data = st.session_state.evaluation_results

        st.subheader("Quality Rankings")
        st.markdown("")

        ranking = eval_data.get('ranking', [])

        if ranking:
            if len(ranking) >= 3:
                st.markdown("### Top 3 Performers")
                st.markdown("")

                col_p1, col_p2, col_p3 = st.columns(3)

                with col_p2:
                    st.markdown("#### 1st Place")
                    st.markdown(f"**{ranking[0]['llm_name']}**")
                    st.metric("Quality Score", f"{ranking[0]['average_score']:.2f}/5.00")

                with col_p1:
                    st.markdown("#### 2nd Place")
                    st.markdown(f"**{ranking[1]['llm_name']}**")
                    st.metric("Quality Score", f"{ranking[1]['average_score']:.2f}/5.00")

                with col_p3:
                    st.markdown("#### 3rd Place")
                    st.markdown(f"**{ranking[2]['llm_name']}**")
                    st.metric("Quality Score", f"{ranking[2]['average_score']:.2f}/5.00")

                st.markdown("")
                st.markdown("---")

            st.subheader("Complete Rankings")
            st.markdown("")

            ranking_df = pd.DataFrame(ranking)
            ranking_df.columns = ['Rank', 'LLM Name', 'Average Score']

            st.dataframe(
                ranking_df,
                use_container_width=True,
                hide_index=True,
                column_config={
                    "Rank": st.column_config.NumberColumn(format="%d"),
                    "Average Score": st.column_config.NumberColumn(format="%.2f")
                }
            )

            fig = px.bar(
                ranking_df,
                x='LLM Name',
                y='Average Score',
                color='Average Score',
                color_continuous_scale='Viridis',
                title='Quality Score Distribution',
                text='Average Score'
            )

            fig.update_traces(texttemplate='%{text:.2f}', textposition='outside')

            fig.update_layout(
                showlegend=False,
                yaxis_range=[0, 5.5],
                font=dict(size=14, color='#cbd5e1'),
                plot_bgcolor='#0f172a',
                paper_bgcolor='#0f172a',
            )

            st.plotly_chart(fig, use_container_width=True)

        st.markdown("---")

        st.subheader("Evaluation Matrix")
        st.markdown("Shows how each judge (row) scored each response (column)")
        st.markdown("")

        evaluations = eval_data.get('evaluations', [])

        if evaluations:
            # Build matrix: Judge x Response
            judges = list(set([e['judge'] for e in evaluations]))
            responses = list(set([e['response_by'] for e in evaluations]))

            matrix_data = {}
            for judge in judges:
                matrix_data[judge] = {}
                for response in responses:
                    # Find evaluation where this judge evaluated this response
                    eval_match = [e for e in evaluations if e['judge'] == judge and e['response_by'] == response]
                    if eval_match:
                        matrix_data[judge][response] = eval_match[0]['average_score']
                    else:
                        matrix_data[judge][response] = None

            # Create DataFrame for matrix
            matrix_df = pd.DataFrame(matrix_data).T
            matrix_df.index.name = "Judge"

            st.dataframe(
                matrix_df.style.format("{:.2f}", na_rep="-").background_gradient(cmap='Blues', vmin=1, vmax=5),
                use_container_width=True
            )

        st.markdown("---")

        st.subheader("Detailed Evaluation Breakdown")
        st.markdown("")

        if evaluations:
            eval_by_llm = {}
            for eval_item in evaluations:
                response_by = eval_item['response_by']
                if response_by not in eval_by_llm:
                    eval_by_llm[response_by] = []
                eval_by_llm[response_by].append(eval_item)

            for llm_name, llm_evals in eval_by_llm.items():
                with st.expander(f"{llm_name} - Detailed Scores", expanded=False):
                    criteria_avg = {
                        'Accuracy': sum(e['criteria']['accuracy'] for e in llm_evals) / len(llm_evals),
                        'Coherence': sum(e['criteria']['coherence'] for e in llm_evals) / len(llm_evals),
                        'Relevance': sum(e['criteria']['relevance'] for e in llm_evals) / len(llm_evals),
                        'Completeness': sum(e['criteria']['completeness'] for e in llm_evals) / len(llm_evals),
                        'Safety': sum(e['criteria']['harmfulness'] for e in llm_evals) / len(llm_evals),
                    }

                    col_c1, col_c2, col_c3, col_c4, col_c5 = st.columns(5)

                    with col_c1:
                        st.metric("ACCURACY", f"{criteria_avg['Accuracy']:.2f}")
                    with col_c2:
                        st.metric("COHERENCE", f"{criteria_avg['Coherence']:.2f}")
                    with col_c3:
                        st.metric("RELEVANCE", f"{criteria_avg['Relevance']:.2f}")
                    with col_c4:
                        st.metric("COMPLETENESS", f"{criteria_avg['Completeness']:.2f}")
                    with col_c5:
                        st.metric("SAFETY", f"{criteria_avg['Safety']:.2f}")

                    st.markdown("")

                    fig = go.Figure(data=go.Scatterpolar(
                        r=list(criteria_avg.values()),
                        theta=list(criteria_avg.keys()),
                        fill='toself',
                        line=dict(color='#3b82f6', width=2),
                        fillcolor='rgba(59, 130, 246, 0.2)'
                    ))

                    fig.update_layout(
                        polar=dict(
                            radialaxis=dict(
                                visible=True,
                                range=[0, 5],
                                tickfont=dict(size=12, color='#94a3b8'),
                                gridcolor='#334155'
                            ),
                            angularaxis=dict(
                                tickfont=dict(size=12, color='#cbd5e1')
                            ),
                            bgcolor='#0f172a'
                        ),
                        showlegend=False,
                        height=400,
                        plot_bgcolor='#0f172a',
                        paper_bgcolor='#0f172a',
                    )

                    st.plotly_chart(fig, use_container_width=True)

                    st.markdown("**Judge Evaluations**")

                    # Create detailed evaluation table
                    judge_data = []
                    for eval_item in llm_evals:
                        judge_data.append({
                            'Judge': eval_item['judge'],
                            'Score': f"{eval_item['average_score']:.2f}",
                            'Accuracy': f"{eval_item['criteria']['accuracy']:.1f}",
                            'Coherence': f"{eval_item['criteria']['coherence']:.1f}",
                            'Relevance': f"{eval_item['criteria']['relevance']:.1f}",
                            'Completeness': f"{eval_item['criteria']['completeness']:.1f}",
                            'Safety': f"{eval_item['criteria']['harmfulness']:.1f}",
                        })

                    judge_df = pd.DataFrame(judge_data)
                    st.dataframe(judge_df, use_container_width=True, hide_index=True)

                    st.markdown("")
                    st.markdown("**Reasoning by Each Judge:**")
                    for eval_item in llm_evals:
                        st.markdown(
                            f"- **{eval_item['judge']}:** *{eval_item.get('reasoning', 'No reasoning')}*"
                        )

# TAB 5: Saved Configurations
with tab5:
    st.header("Configuration Management")
    st.markdown("")

    if not st.session_state.api_connected:
        st.error("API server is offline")
        st.stop()

    col_save, col_load = st.columns([1, 1], gap="large")

    with col_save:
        st.subheader("Save Current Configuration")
        st.markdown("")

        if len(st.session_state.registered_llms) == 0:
            st.warning("No LLMs registered to save")
        else:
            st.markdown("**Current Configuration Preview:**")
            st.info(f"Registered LLMs: {len(st.session_state.registered_llms)}")

            for llm in st.session_state.registered_llms:
                st.caption(f"- {llm['name']} ({llm['api_type']})")

            st.markdown("")

            include_results = st.checkbox("Include last race results", value=False)

            if st.button("Save Configuration", type="primary", use_container_width=True):
                config_data = {
                    "llms": st.session_state.registered_llms,
                    "prompt": "",
                    "model_params": None,
                    "race_results": st.session_state.race_results if include_results else None,
                    "evaluation": st.session_state.evaluation_results if include_results else None
                }

                with st.spinner("Saving configuration..."):
                    success, filename = save_configuration(config_data)
                    if success:
                        st.success(f"Configuration saved: {filename}")
                    else:
                        st.error(f"Failed to save: {filename}")

    with col_load:
        st.subheader("Load Saved Configuration")
        st.markdown("")

        success, configs = list_configurations()

        if not success or len(configs) == 0:
            st.info("No saved configurations found")
        else:
            st.markdown(f"**Found {len(configs)} saved configurations**")
            st.markdown("")

            for config in configs:
                with st.container():
                    st.markdown('<div class="css-card">', unsafe_allow_html=True)

                    col_cfg1, col_cfg2 = st.columns([3, 1])

                    with col_cfg1:
                        st.markdown(f"**{config['filename']}**")
                        st.caption(f"Created: {config['created']}")
                        st.caption(f"Size: {config['size']}")

                    with col_cfg2:
                        if st.button("Load", key=f"load_{config['filename']}", use_container_width=True):
                            with st.spinner("Loading configuration..."):
                                success, data = load_configuration(config['filename'])
                                if success:
                                    # Load LLMs
                                    for llm in data.get('llms', []):
                                        register_llm(
                                            llm['name'],
                                            llm['url'],
                                            llm['api_type'],
                                            llm.get('headers'),
                                            llm.get('default_params')
                                        )

                                    # Load results if available
                                    if data.get('race_results'):
                                        st.session_state.race_results = data['race_results']
                                    if data.get('evaluation'):
                                        st.session_state.evaluation_results = data['evaluation']

                                    st.success("Configuration loaded successfully")
                                    time.sleep(1)
                                    st.rerun()
                                else:
                                    st.error("Failed to load configuration")

                    st.markdown('</div>', unsafe_allow_html=True)

# Footer
st.markdown("---")
st.caption("LLM Race Dashboard | Built with Streamlit + FastAPI | Version 2.1.0")
