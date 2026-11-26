"""Sketch processing, Gemini analysis, prompt building, and 3D extraction router."""

from __future__ import annotations

from io import BytesIO
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image

from ai_engine.config import SAMPLES_DIR
from ai_engine.gemini_service import analyze_landscape_sketch, extract_scene_layout
from ai_engine.prompt_builder import (
    CAMERA_MODIFIERS,
    LIGHTING_MODIFIERS,
    STYLE_PROMPTS,
    build_prompt,
    summarize_scene_for_prompt,
)
from ai_engine.sketch_processor import (
    PROCESSING_METHODS,
    image_to_data_url,
    normalize_image,
    process_sketch,
)
from backend.schemas import PromptBuildRequest

router = APIRouter(prefix="/api/sketch", tags=["sketch"])


def _read_upload_image(upload: UploadFile) -> tuple[Image.Image, bytes]:
    raw = upload.file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    try:
        image = normalize_image(Image.open(BytesIO(raw)))
        return image, raw
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}") from exc


@router.get("/options")
def get_sketch_options():
    return {
        "processing_methods": list(PROCESSING_METHODS),
        "styles": list(STYLE_PROMPTS.keys()),
        "lighting_options": list(LIGHTING_MODIFIERS.keys()),
        "camera_views": list(CAMERA_MODIFIERS.keys()),
    }


@router.get("/samples")
def list_sample_sketches():
    samples = [
        {
            "id": "topdown_pool",
            "title": "Poolside Pergola Plan",
            "category": "Top-Down Architectural Sketch",
            "filename": "sketch_topdown_pool.jpg",
            "url": "/media/samples/sketch_topdown_pool.jpg",
            "recommendedStyle": "Luxury Contemporary",
        },
        {
            "id": "courtyard_waterfall",
            "title": "Courtyard Waterfall & Lounge",
            "category": "Contemporary Perspective",
            "filename": "sketch_courtyard_waterfall.jpg",
            "url": "/media/samples/sketch_courtyard_waterfall.jpg",
            "recommendedStyle": "Modern Minimalist",
        },
        {
            "id": "bridge_gazebo",
            "title": "Lotus Pond, Bridge & Gazebo",
            "category": "Traditional Garden Perspective",
            "filename": "sketch_bridge_gazebo.jpg",
            "url": "/media/samples/sketch_bridge_gazebo.jpg",
            "recommendedStyle": "Natural Cottage",
        },
    ]
    return [s for s in samples if (SAMPLES_DIR / s["filename"]).exists()]


@router.post("/process")
def process_sketch_endpoint(
    file: UploadFile = File(...),
    method: str = Form("Pencil Sketch"),
    threshold1: int = Form(50),
    threshold2: int = Form(150),
):
    if method not in PROCESSING_METHODS:
        raise HTTPException(status_code=400, detail=f"Unsupported method '{method}'.")
    if method == "Edge Detection" and threshold1 >= threshold2:
        raise HTTPException(status_code=400, detail="Upper threshold must exceed lower threshold.")

    image, raw = _read_upload_image(file)
    processed = process_sketch(image, method, threshold1=threshold1, threshold2=threshold2)

    return {
        "filename": file.filename or "sketch.png",
        "width": image.width,
        "height": image.height,
        "size_bytes": len(raw),
        "method": method,
        "original_data_url": image_to_data_url(image, "PNG"),
        "processed_data_url": image_to_data_url(processed, "PNG"),
    }


@router.post("/analyze")
def analyze_sketch_endpoint(file: UploadFile = File(...)):
    image, _ = _read_upload_image(file)
    try:
        analysis = analyze_landscape_sketch(image)
        return {"analysis": analysis}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/extract-3d")
def extract_3d_scene_endpoint(file: UploadFile = File(...)):
    image, _ = _read_upload_image(file)
    try:
        scene = extract_scene_layout(image)
        return {"scene": scene}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/build-prompt")
def build_prompt_endpoint(payload: PromptBuildRequest):
    prompt = build_prompt(
        analysis=payload.analysis,
        style=payload.style,
        custom_prompt=payload.custom_prompt,
        lighting=payload.lighting,
        camera_view=payload.camera_view,
    )
    return {"prompt": prompt}


@router.post("/scene-prompt")
def summarize_scene_prompt_endpoint(scene: dict):
    return {"prompt": summarize_scene_for_prompt(scene)}
