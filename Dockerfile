# Multi-stage Docker build for LLM Race Application
# Stage 1: Build React Frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /app/ui

# Copy package files
COPY ui/package*.json ./

# Install dependencies
RUN npm ci

# Copy UI source code
COPY ui/ ./

# Build React app for production
RUN npm run build

# Stage 2: Setup Python Backend
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy backend requirements
COPY api/pyproject.toml ./

# Install Python dependencies
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir \
    fastapi>=0.100.0 \
    uvicorn>=0.23.0 \
    httpx>=0.24.0 \
    pydantic>=2.0.0 \
    aioboto3>=12.0.0

# Copy backend source code
COPY api/ ./

# Copy built React app from frontend-builder stage
COPY --from=frontend-builder /app/ui/dist ./static

# Create configurations directory
RUN mkdir -p configurations

# Expose port 7860 (Hugging Face Spaces default)
EXPOSE 7860

# Run FastAPI with uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
