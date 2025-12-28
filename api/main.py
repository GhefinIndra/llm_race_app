from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from routes.routes import create_routes
import uvicorn
import os
from pathlib import Path

# Create FastAPI app
app = FastAPI(
    title="LLM Race Application API",
    description="Compare multiple LLM APIs for quality and speed",
    version="2.0.0"
)

# Enable CORS for frontend
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all API routes
create_routes(app)

# Serve React static files (for production deployment)
static_dir = Path(__file__).parent / "static"
if static_dir.exists():
    # Mount static assets (JS, CSS, images)
    app.mount("/assets", StaticFiles(directory=static_dir / "assets"), name="assets")

    # Serve index.html for all non-API routes (SPA routing)
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # If path is API route, skip
        if full_path.startswith("api") or full_path in ["docs", "redoc", "openapi.json"]:
            return {"error": "Not found"}

        # Serve index.html for all other routes
        index_path = static_dir / "index.html"
        if index_path.exists():
            return FileResponse(index_path)
        return {"error": "Frontend not found"}

if __name__ == "__main__":
    print("=" * 60)
    print("LLM Race Application - FastAPI Backend")
    print("=" * 60)
    print("API Server: http://localhost:8000")
    print("API Docs: http://localhost:8000/docs")
    print("=" * 60)
    print("\nStarting server...\n")

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
