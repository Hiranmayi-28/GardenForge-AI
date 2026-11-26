"""Gemini Vision landscape sketch analysis and validated 3D scene extraction service."""

from __future__ import annotations

import json
import math
import time
import uuid
from typing import Any

from google import genai
from google.genai import types
from PIL import Image

from ai_engine.config import get_secret
from ai_engine.prompt_builder import STYLE_PROMPTS

MODEL_NAME = "gemini-2.5-flash"

VALID_ASSET_FOOTPRINTS: dict[str, float] = {
    "tree_deciduous": 1.9,
    "tree_palm": 1.6,
    "tree_maple": 1.7,
    "shrub_round": 0.95,
    "flower_bed": 1.85,
    "planter_pot": 0.65,
    "pool_rect": 4.3,
    "pond_lotus": 2.8,
    "waterfall_wall": 2.4,
    "pergola_lounge": 2.9,
    "gazebo": 2.6,
    "bridge_arch": 1.7,
    "bench_arbor": 1.7,
    "house_patio": 3.8,
    "path_tile": 0.85,
    "stepping_stone": 0.75,
    "bollard_light": 0.5,
    "boulder": 0.85,
}

ASSET_TYPE_ALIASES: dict[str, str] = {
    "tree": "tree_deciduous",
    "canopy_tree": "tree_deciduous",
    "palm": "tree_palm",
    "maple": "tree_maple",
    "japanese_maple": "tree_maple",
    "shrub": "shrub_round",
    "bush": "shrub_round",
    "hedge": "shrub_round",
    "flowers": "flower_bed",
    "flowerbed": "flower_bed",
    "planter": "planter_pot",
    "pot": "planter_pot",
    "pool": "pool_rect",
    "swimming_pool": "pool_rect",
    "pond": "pond_lotus",
    "koi_pond": "pond_lotus",
    "waterfall": "waterfall_wall",
    "pergola": "pergola_lounge",
    "lounge": "pergola_lounge",
    "bridge": "bridge_arch",
    "arbor": "bench_arbor",
    "bench": "bench_arbor",
    "house": "house_patio",
    "patio": "house_patio",
    "paver": "path_tile",
    "pathway": "path_tile",
    "light": "bollard_light",
    "lamp": "bollard_light",
    "rock": "boulder",
    "stone": "stepping_stone",
}

ANALYSIS_PROMPT = """
You are GardenForge AI, a professional landscape architect.

Analyze the uploaded garden sketch carefully.

Provide the following sections:

1. Overall Garden Layout
2. Visible Trees and Plants
3. Pathways and Walking Areas
4. Water Features
5. Seating and Outdoor Structures
6. Recommended Landscape Style
7. Design Improvement Suggestions

Finally, provide a detailed image-generation prompt.

IMPORTANT:
- Preserve the original sketch layout.
- Describe only features visible in the image.
- Clearly distinguish observations from suggestions.
- Use professional landscape architecture terminology.
"""

SCENE_EXTRACTION_PROMPT = """
You are a 3D landscape CAD assistant. Inspect this garden sketch or reference image and
translate its visible layout into a clean JSON 3D scene layout on a rectangular lot
centered at (0, 0).

Return ONLY valid JSON matching this exact schema:
{
  "lotWidth": number between 16 and 32 (meters, default 20),
  "lotDepth": number between 16 and 32 (meters, default 20),
  "recommendedStyle": one of ["Modern Minimalist", "Tropical Paradise", "Japanese Zen", "Mediterranean", "Luxury Contemporary", "Natural Cottage"],
  "summary": "short 1-sentence description of the spatial layout",
  "items": [
    {
      "type": one of [
        "tree_deciduous", "tree_palm", "tree_maple", "shrub_round", "flower_bed",
        "pool_rect", "pond_lotus", "waterfall_wall",
        "pergola_lounge", "gazebo", "bridge_arch", "house_patio", "bench_arbor",
        "stepping_stone", "path_tile", "bollard_light", "planter_pot", "boulder"
      ],
      "label": "short human name",
      "x": number (meters from center, negative = left, positive = right),
      "z": number (meters from center, negative = back/top, positive = front/bottom),
      "rotationY": number (radians, e.g. 0, 1.57, 3.14),
      "scale": number between 0.6 and 2.2
    }
  ]
}

Guidelines:
- Keep items within [-lotWidth/2 + 1, lotWidth/2 - 1] and [-lotDepth/2 + 1, lotDepth/2 - 1].
- Include between 8 and 28 items accurately reflecting the major features in the sketch.
- For stepping stone paths, place individual "stepping_stone" items along the path curve or line.
"""


def get_gemini_client() -> genai.Client:
    """Create a Google GenAI client using GEMINI_API_KEY."""
    api_key = get_secret("GEMINI_API_KEY")
    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing. Add it to your .env file (see .env.example) and restart the server."
        )
    return genai.Client(api_key=api_key)


def _call_with_retry(func):
    for attempt in range(3):
        try:
            return func()
        except ValueError:
            raise
        except Exception as error:
            message = str(error)
            lower = message.lower()
            if "api key" in lower or "permission" in lower or "401" in message or "403" in message:
                raise RuntimeError(f"Gemini authentication error: {message}") from error
            temporary = "503" in message or "UNAVAILABLE" in message or "429" in message
            if temporary and attempt < 2:
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"Gemini request failed: {message}") from error


def _coerce_float(val: Any, default: float) -> float:
    try:
        parsed = float(val)
        return parsed if math.isfinite(parsed) else default
    except (TypeError, ValueError):
        return default


def validate_extracted_scene(raw_scene: Any) -> dict[str, Any]:
    """Validate and sanitize Gemini-extracted 3D scene JSON (types, bounds, IDs, overlaps)."""
    if not isinstance(raw_scene, dict):
        raise RuntimeError("Gemini returned a non-object 3D scene payload.")

    lot_width = int(max(12, min(32, round(_coerce_float(raw_scene.get("lotWidth"), 20) / 2) * 2)))
    lot_depth = int(max(12, min(32, round(_coerce_float(raw_scene.get("lotDepth"), 20) / 2) * 2)))

    rec_style = str(raw_scene.get("recommendedStyle") or "Luxury Contemporary").strip()
    if rec_style not in STYLE_PROMPTS:
        rec_style = "Luxury Contemporary"

    summary = str(raw_scene.get("summary") or "AI-extracted 3D garden layout").strip()[:300]

    raw_items = raw_scene.get("items")
    if not isinstance(raw_items, list):
        raw_items = []

    validated_items: list[dict[str, Any]] = []
    skipped_count = 0

    for idx, entry in enumerate(raw_items[:40]):
        if not isinstance(entry, dict):
            skipped_count += 1
            continue

        raw_type = str(entry.get("type") or "").strip().lower().replace(" ", "_").replace("-", "_")
        resolved_type = (
            raw_type
            if raw_type in VALID_ASSET_FOOTPRINTS
            else ASSET_TYPE_ALIASES.get(raw_type)
        )
        if not resolved_type:
            skipped_count += 1
            continue

        scale = round(max(0.6, min(2.2, _coerce_float(entry.get("scale"), 1.0))), 2)
        rot_y = round(_coerce_float(entry.get("rotationY"), 0.0), 3)
        radius = VALID_ASSET_FOOTPRINTS[resolved_type] * scale
        pad = min(2.4, max(0.5, radius * 0.55))
        half_w = max(1.0, lot_width / 2.0 - pad)
        half_d = max(1.0, lot_depth / 2.0 - pad)

        pref_x = max(-half_w, min(half_w, _coerce_float(entry.get("x"), 0.0)))
        pref_z = max(-half_d, min(half_d, _coerce_float(entry.get("z"), 0.0)))

        # Resolve major overlaps while preserving layout intent (stepping stones & bridges stay close)
        x, z = round(pref_x, 2), round(pref_z, 2)
        if resolved_type not in ("stepping_stone", "path_tile", "bridge_arch"):
            for step in range(48):
                cx = max(-half_w, min(half_w, pref_x + (0 if step == 0 else math.cos(step * 0.8) * (0.6 + step * 0.2))))
                cz = max(-half_d, min(half_d, pref_z + (0 if step == 0 else math.sin(step * 0.8) * (0.6 + step * 0.2))))
                overlaps = False
                for existing in validated_items:
                    if existing["type"] in ("stepping_stone", "path_tile"):
                        continue
                    min_dist = (radius + VALID_ASSET_FOOTPRINTS[existing["type"]] * existing["scale"]) * 0.72
                    if math.hypot(cx - existing["x"], cz - existing["z"]) < min_dist:
                        overlaps = True
                        break
                if not overlaps:
                    x, z = round(cx, 2), round(cz, 2)
                    break

        label = str(entry.get("label") or resolved_type.replace("_", " ").title()).strip()[:80]
        validated_items.append(
            {
                "id": f"gem-{resolved_type}-{idx}-{uuid.uuid4().hex[:6]}",
                "type": resolved_type,
                "label": label,
                "x": x,
                "z": z,
                "rotationY": rot_y,
                "scale": scale,
            }
        )

    return {
        "lotWidth": lot_width,
        "lotDepth": lot_depth,
        "recommendedStyle": rec_style,
        "summary": summary,
        "skippedCount": skipped_count,
        "items": validated_items,
    }


def analyze_landscape_sketch(image: Image.Image) -> str:
    """Run the 7-section architectural critique on a garden sketch."""
    client = get_gemini_client()

    def _run():
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[ANALYSIS_PROMPT, image],
        )
        if not response.text:
            raise RuntimeError("Empty Gemini response.")
        return response.text

    return _call_with_retry(_run)


def extract_scene_layout(image: Image.Image) -> dict[str, Any]:
    """Extract and validate structured 3D garden items from a sketch for Three.js."""
    client = get_gemini_client()

    def _run():
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[SCENE_EXTRACTION_PROMPT, image],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        if not response.text:
            raise RuntimeError("Empty Gemini scene extraction response.")
        raw = response.text.strip()
        if raw.startswith("```"):
            raw = raw.strip("`")
            if raw.startswith("json"):
                raw = raw[4:].strip()
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise RuntimeError(f"Gemini returned invalid JSON for 3D scene: {exc}") from exc
        return validate_extracted_scene(parsed)

    return _call_with_retry(_run)
