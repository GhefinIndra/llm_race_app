# Use Python 3.11 slim image
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy pyproject.toml
COPY pyproject.toml ./

# Install Python dependencies
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir \
    fastapi>=0.100.0 \
    uvicorn>=0.23.0 \
    httpx>=0.24.0 \
    pydantic>=2.0.0 \
    aioboto3>=12.0.0 \
    streamlit>=1.28.0 \
    plotly>=5.17.0 \
    pandas>=2.0.0

# Copy application files
COPY . .

# Create configurations directory
RUN mkdir -p configurations

# Expose port 7860 for Hugging Face Spaces
EXPOSE 7860

# Create startup script that runs both FastAPI and Streamlit
RUN echo '#!/bin/bash\n\
python main.py &\n\
sleep 5\n\
streamlit run streamlit_app.py --server.port 7860 --server.address 0.0.0.0 --server.headless true\n\
' > /app/start.sh && chmod +x /app/start.sh

# Run the application
CMD ["/app/start.sh"]
