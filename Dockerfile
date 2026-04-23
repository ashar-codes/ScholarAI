# =============================================================
# ScholarAI — production Dockerfile for Hugging Face Spaces
# =============================================================
# Stage 1: Build the React frontend
# -------------------------------------------------------------
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --legacy-peer-deps
COPY frontend/ ./
RUN npm run build

# -------------------------------------------------------------
# Stage 2: Python backend + bundled static assets
# -------------------------------------------------------------
FROM python:3.11-slim
WORKDIR /app

# System deps (poppler not strictly needed; pypdf is pure Python)
RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential \
    && rm -rf /var/lib/apt/lists/*

# Python deps
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Application code
COPY backend ./backend

# Built frontend → /app/static (served by FastAPI StaticFiles)
COPY --from=frontend-builder /app/frontend/dist ./static

# HF Spaces injects PORT=7860
ENV PORT=7860
EXPOSE 7860

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]
