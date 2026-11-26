# Stage 1: Build React + TypeScript + Three.js production bundle
FROM node:22-slim AS frontend-builder
WORKDIR /app/web
COPY web/package.json web/package-lock.json* ./
RUN npm install
COPY web/ ./
RUN npm run build

# Stage 2: Single unified Python + FastAPI server serving API + React static files
FROM python:3.11-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 libgl1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY ai_engine/ ./ai_engine/
COPY backend/ ./backend/
COPY database/ ./database/
COPY assets/ ./assets/
COPY run.py ./
COPY --from=frontend-builder /app/web/dist ./web/dist

RUN mkdir -p generated_designs/uploads generated_designs/renders

EXPOSE 8000
CMD ["python", "run.py"]
