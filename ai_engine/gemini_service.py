"""Gemini Vision landscape sketch analysis and 3D scene extraction service."""

from __future__ import annotations

import json
import time
from typing import Any

from google import genai
from google.genai import types
from PIL import Image

from ai_engine.config import get_secret

MODEL_NAME = "gemini-2.5-flash"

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
        raise ValueError("Gemini API key (GEMINI_API_KEY) is missing!")
    return genai.Client(api_key=api_key)


def _call_with_retry(func):
    for attempt in range(3):
        try:
            return func()
        except Exception as error:
            message = str(error)
            temporary = "503" in message or "UNAVAILABLE" in message or "429" in message
            if temporary and attempt < 2:
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"Gemini request failed: {message}") from error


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
    """Extract structured 3D garden items from a sketch for the Three.js editor."""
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
        return json.loads(raw)

    return _call_with_retry(_run)
