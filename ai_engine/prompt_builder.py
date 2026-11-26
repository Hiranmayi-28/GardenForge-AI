"""Prompt assembly utilities for landscape architecture AI generation."""

from __future__ import annotations

from typing import Any

STYLE_PROMPTS: dict[str, str] = {
    "Modern Minimalist": (
        "modern minimalist garden, geometric planting beds, clean travertine and architectural "
        "concrete pathways, manicured lawn, sleek water wall, and sculptural evergreen foliage"
    ),
    "Tropical Paradise": (
        "lush tropical resort garden, layered palms, broad-leaf heliconia and bird-of-paradise, "
        "vibrant flowering shrubs, natural stone paths, and crystal-clear water features"
    ),
    "Japanese Zen": (
        "serene Japanese zen sanctuary, koi pond with river boulders, Japanese maple trees, "
        "raked granite gravel patterns, bamboo screening, and granite stone lanterns"
    ),
    "Mediterranean": (
        "sun-drenched Mediterranean courtyard garden, terracotta urn planters, gnarled olive trees, "
        "fragrant lavender borders, warm limestone paving, and stucco garden walls"
    ),
    "Luxury Contemporary": (
        "luxury contemporary residential landscape, bespoke slatted cedar pergola, upholstered "
        "outdoor lounge furniture, architectural bollard lighting, lap pool, and layered plantings"
    ),
    "Natural Cottage": (
        "lush English cottage garden, abundant colorful perennial borders, curved flagstone "
        "pathways, vine-draped timber arbor, arched pond bridge, and timber gazebo"
    ),
}

LIGHTING_MODIFIERS: dict[str, str] = {
    "Natural Daylight": "crisp natural midday daylight, soft realistic shadows, true-to-life botanical greens",
    "Golden Hour": "warm late-afternoon golden hour sunlight, long dramatic shadows, glowing foliage rim light",
    "Soft Twilight": "blue-hour twilight ambiance, warm recessed pathway bollards, glowing pergola lanterns and underwater pool lights",
    "Morning Mist": "soft diffused morning sunlight, gentle atmospheric depth, fresh dewy foliage textures",
}

CAMERA_MODIFIERS: dict[str, str] = {
    "Preserve Reference View": "strictly preserve the camera perspective, framing, and proportions of the reference image",
    "Eye-Level Perspective": "eye-level architectural landscape photography perspective (28mm lens) with natural human-scale depth",
    "Top-Down Site Plan": "orthographic top-down architectural site masterplan render with crisp spatial clarity",
    "Isometric Courtyard": "elevated three-quarter architectural visualization showing full garden depth and zoning",
}


def build_prompt(
    analysis: str = "",
    style: str = "Modern Minimalist",
    custom_prompt: str = "",
    lighting: str = "Natural Daylight",
    camera_view: str = "Preserve Reference View",
) -> str:
    """Build a unified, structured landscape architecture generation prompt."""
    style_description = STYLE_PROMPTS.get(style, STYLE_PROMPTS["Modern Minimalist"])
    lighting_description = LIGHTING_MODIFIERS.get(lighting, LIGHTING_MODIFIERS["Natural Daylight"])
    camera_description = CAMERA_MODIFIERS.get(camera_view, CAMERA_MODIFIERS["Preserve Reference View"])

    sections = [
        "Create a photorealistic, editorial-grade residential landscape architecture visualization (Lumion / D5 Render architectural photography quality).",
        f"\nSELECTED LANDSCAPE STYLE:\n{style_description}",
        f"\nLIGHTING & ATMOSPHERE:\n{lighting_description}",
        f"\nCAMERA & COMPOSITION:\n{camera_description}",
    ]

    if analysis and analysis.strip():
        sections.append(f"\nORIGINAL SKETCH ANALYSIS:\n{analysis.strip()}")

    user_note = (
        custom_prompt.strip()
        if custom_prompt
        else "Create a balanced, professionally landscaped outdoor sanctuary with realistic stone, timber, foliage, and water reflections."
    )
    sections.append(f"\nADDITIONAL USER INSTRUCTIONS:\n{user_note}")

    sections.append(
        "\nREQUIREMENTS:\n"
        "- Preserve the original garden boundaries, building massing, and spatial arrangement.\n"
        "- Maintain existing pathways, water features, pergolas, bridges, and structures.\n"
        "- Render physically accurate botanical specimens, natural stone/timber grain, crisp shadows, and water reflections.\n"
        "- Avoid cartoonish, flat, or toy-like textures; output authentic architectural photography."
    )

    return "\n".join(sections)


def summarize_scene_for_prompt(scene_json: dict[str, Any]) -> str:
    """Generate a concise natural-language summary of a 3D GardenScene for AI rendering."""
    items = scene_json.get("items") or []
    counts: dict[str, int] = {}
    for item in items:
        label = str(item.get("label") or item.get("type") or "").strip()
        if not label:
            continue
        counts[label] = counts.get(label, 0) + 1

    parts = [f"{qty}x {name}" if qty > 1 else name for name, qty in list(counts.items())[:12]]
    ground = str(scene_json.get("groundStyle") or "lush_lawn").replace("_", " ")
    elev = float(scene_json.get("sunElevation") or 48)
    tod = "twilight lighting" if elev < 15 else "golden hour sunlight" if elev < 32 else "natural daylight"

    if not parts:
        return f"Residential garden courtyard with {ground} and {tod}."
    return (
        f"Preserve the exact 3D residential garden layout featuring {', '.join(parts)}, "
        f"set on {ground} under {tod}. Render realistic foliage, stone textures, timber grain, and reflective water."
    )
