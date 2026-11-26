"""Unified FastAPI application serving API endpoints, media, and the built React SPA."""

from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from ai_engine.config import ASSETS_DIR, GENERATED_DIR, WEB_DIST_DIR
from backend.database import init_db
from backend.routers import auth, projects, render, sketch


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="GardenForge AI",
    description="Unified AI-Powered 3D Landscape Design Platform",
    version="2.0.0",
    lifespan=lifespan,
)

# Permissive CORS only matters during local Vite dev server (:5173 -> :8000);
# in production both React and FastAPI share the exact same origin and port.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(sketch.router)
app.include_router(render.router)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "GardenForge AI",
        "frontend_built": (WEB_DIST_DIR / "index.html").exists(),
    }


# Serve generated designs, uploads, sample sketches, and gallery assets under /media
app.mount("/media/uploads", StaticFiles(directory=str(GENERATED_DIR / "uploads")), name="media_uploads")
app.mount("/media/renders", StaticFiles(directory=str(GENERATED_DIR / "renders")), name="media_renders")
app.mount("/media/samples", StaticFiles(directory=str(ASSETS_DIR / "samples")), name="media_samples")
app.mount("/media/gallery", StaticFiles(directory=str(ASSETS_DIR / "gallery")), name="media_gallery")

# Mount compiled Vite assets if present
if (WEB_DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(WEB_DIST_DIR / "assets")), name="web_assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    """Serve static files from web/dist or fallback to index.html for client-side routing."""
    if full_path.startswith("api/") or full_path.startswith("media/"):
        raise HTTPException(status_code=404, detail="Endpoint not found.")

    if WEB_DIST_DIR.exists():
        candidate = (WEB_DIST_DIR / full_path).resolve()
        if (
            full_path
            and candidate.is_file()
            and str(candidate).startswith(str(WEB_DIST_DIR.resolve()))
        ):
            return FileResponse(candidate)

        index_file = WEB_DIST_DIR / "index.html"
        if index_file.exists():
            return FileResponse(index_file)

    return {
        "message": "GardenForge AI API is running. Build the React frontend (`npm --prefix web run build`) to serve the UI on this URL."
    }
