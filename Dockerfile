
# 1. Use official Python image
FROM python:3.12-slim

# 2. Set working directory inside container
WORKDIR /app

# 3. Prevent Python from generating .pyc files
ENV PYTHONDONTWRITEBYTECODE=1

# 4. Display Python logs immediately
ENV PYTHONUNBUFFERED=1

# 5. Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# 6. Copy requirements first (better Docker layer caching)
COPY requirements.txt .

# 7. Install Python dependencies
RUN python -m pip install --no-cache-dir --upgrade pip \
    --timeout 300 \
    --trusted-host pypi.org \
    --trusted-host files.pythonhosted.org \
    && python -m pip install --no-cache-dir -r requirements.txt \
    --timeout 300 \
    --trusted-host pypi.org \
    --trusted-host files.pythonhosted.org

# 8. Copy application code
COPY . .

# 9. Expose FastAPI port
EXPOSE 8000

# 10. Start FastAPI application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
