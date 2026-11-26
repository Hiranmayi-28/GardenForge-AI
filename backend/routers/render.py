"""AI Landscape rendering (Cloudflare FLUX.2 Klein 9B / Replicate) & Gallery router."""

from __future__ import annotations

from io import BytesIO
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from PIL import Image
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from ai_engine.config import RENDERS_DIR, UPLOADS_DIR, get_ai_diagnostics
from ai_engine.image_generator import (
    generate_cloudflare_image,
    generate_landscape,
    is_cloudflare_configured,
    is_replicate_configured,
)
from ai_engine.sketch_processor import normalize_image
from backend.auth import get_current_user_optional
from backend.database import get_db
from backend.routers.projects import _serialize_generation
from backend.schemas import GenerationOut
from database.models import DesignGeneration, Project, User

router = APIRouter(prefix="/api", tags=["render-gallery"])


@router.get("/ai/diagnostics")
def get_diagnostics():
    """Return safe, non-secret AI credential readiness & setup instructions."""
    return get_ai_diagnostics()


@router.get("/render/providers")
def get_render_providers():
    return {
        "providers": [
            {
                "id": "cloudflare",
                "name": "Cloudflare Workers AI · FLUX.2 Klein 9B",
                "configured": is_cloudflare_configured(),
                "default": True,
                "resolution": "1024 × 1024",
            },
            {
                "id": "replicate",
                "name": "Replicate · ControlNet Scribble (Legacy)",
                "configured": is_replicate_configured(),
                "default": False,
                "resolution": "512 × 512",
            },
        ]
    }


@router.post("/render/generate", response_model=GenerationOut)
def generate_render(
    file: UploadFile = File(...),
    title: str = Form("GardenForge Landscape Concept"),
    style: str = Form("Modern Minimalist"),
    lighting: str = Form("Natural Daylight"),
    camera_view: str = Form("Preserve Reference View"),
    prompt: str = Form(""),
    analysis: str = Form(""),
    source_type: str = Form("sketch"),
    provider: str = Form("cloudflare"),
    guidance: float = Form(4.0),
    project_id: int | None = Form(None),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_current_user_optional),
):
    raw = file.file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Reference image file is empty.")

    try:
        reference_img = normalize_image(Image.open(BytesIO(raw)))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid reference image: {exc}") from exc

    # Save source reference image
    uid = uuid.uuid4().hex[:10]
    src_filename = f"src_{uid}.png"
    reference_img.save(UPLOADS_DIR / src_filename, format="PNG")
    src_url = f"/media/uploads/{src_filename}"

    try:
        if provider == "replicate":
            rendered_img = generate_landscape(
                sketch=reference_img,
                prompt=prompt or f"{style} landscape architecture, {lighting}",
            )
            provider_label = "replicate-controlnet-scribble"
        else:
            rendered_img = generate_cloudflare_image(
                sketch=reference_img,
                prompt=prompt,
                style=style,
                lighting=lighting,
                camera_view=camera_view,
                analysis=analysis,
                guidance=guidance,
            )
            provider_label = "cloudflare-flux2-klein-9b"
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    render_filename = f"render_{uid}.png"
    rendered_img.save(RENDERS_DIR / render_filename, format="PNG")
    render_url = f"/media/renders/{render_filename}"

    resolved_project_id = project_id
    if resolved_project_id is not None and not db.get(Project, resolved_project_id):
        resolved_project_id = None

    record = DesignGeneration(
        project_id=resolved_project_id,
        owner_id=user.id if user else None,
        title=title.strip() or f"{style} Concept",
        source_type=source_type,
        style=style,
        lighting=lighting,
        provider=provider_label,
        prompt=prompt,
        gemini_analysis=analysis,
        source_image_url=src_url,
        rendered_image_url=render_url,
        width=rendered_img.width,
        height=rendered_img.height,
    )
    db.add(record)

    if resolved_project_id is not None:
        proj = db.get(Project, resolved_project_id)
        if proj:
            proj.thumbnail_url = render_url

    db.commit()
    db.refresh(record)
    return _serialize_generation(record)


@router.get("/gallery", response_model=list[GenerationOut])
def list_gallery(style: str | None = None, db: Session = Depends(get_db)):
    stmt = select(DesignGeneration).order_by(desc(DesignGeneration.created_at))
    if style and style != "All":
        stmt = stmt.where(DesignGeneration.style == style)
    items = db.scalars(stmt).all()
    return [_serialize_generation(item) for item in items]


@router.delete("/gallery/{generation_id}")
def delete_gallery_item(generation_id: int, db: Session = Depends(get_db)):
    item = db.get(DesignGeneration, generation_id)
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found.")
    db.delete(item)
    db.commit()
    return {"deleted": True, "id": generation_id}
