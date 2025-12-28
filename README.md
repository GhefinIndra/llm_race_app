# LLM Race App

LLM Race is a web application for benchmarking multiple LLM APIs side by side. It sends the same prompt to each configured model, tracks response time, and runs cross-evaluations to produce quality scores and rankings. The UI also provides analytics, saved configurations, and summary generation.

## Features

- Register multiple providers and API keys (OpenAI-compatible endpoints, Anthropic, Gemini, AWS Bedrock, Apilogy)
- Run parallel races and compare response times
- Automatic evaluation across accuracy, coherence, relevance, completeness, and safety
- Streaming progress for race and evaluation jobs
- Final summary generation from the top-ranked model
- Save and load configurations as JSON

## Project Structure

- `api/` FastAPI backend and evaluation engine
- `ui/` React + Vite frontend

## Requirements

- Python 3.8+
- Node.js 18+

## Local Development

### Backend

```bash
cd api
python -m venv .venv
# Windows
.\.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate

pip install -U pip
pip install fastapi uvicorn httpx pydantic aioboto3
python main.py
```

API runs at `http://localhost:8000` and docs at `http://localhost:8000/docs`.

### Frontend

```bash
cd ui
npm install
npm run dev
```

UI runs at `http://localhost:5173`.

## Configuration

- The UI sends LLM configurations with each request. Registered LLMs are stored in memory and reset on server restart.
- Set `VITE_API_URL` to point the UI to a different backend base URL.
- API keys are passed via headers in the UI and should not be committed.

## Core API Endpoints

- `POST /register_llm`
- `GET /registered_llms`
- `DELETE /deregister_llm/{name}`
- `POST /race` (add `use_streaming=true` for async progress)
- `GET /race/status/{race_id}`
- `POST /evaluate` (add `use_streaming=true` for async progress)
- `GET /evaluate/status/{eval_id}`
- `POST /generate_summary`
- `POST /save_configuration`
- `GET /load_configuration/{filename}`
- `GET /list_configurations`

## Docker

```bash
docker build -t llm-race .
docker run -p 7860:7860 llm-race
```

The container serves the built UI from the FastAPI app on port 7860.

## Data Notes

- Saved configurations are written to `api/configurations/*.json`.
- Race and evaluation data are held in memory while jobs are running.
