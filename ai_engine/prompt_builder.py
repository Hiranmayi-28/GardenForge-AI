"""Prompt assembly utilities for landscape architecture AI generation."""

from __future__ import annotations

STYLE_PROMPTS: dict[str, str] = {
    "Modern Minimalist": (
        "modern minimalist garden, geometric planting beds, clean stone pathways, "
        "manicured lawn, architectural concrete edging, and sculptural foliage"
    ),
    "Tropical Paradise": (
        "lush tropical garden, palm trees, exotic broad-leaf plants, vibrant flowering "
        "foliage, natural stone pathways, and resort-style water accents"
    ),
    "Japanese Zen": (
        "peaceful Japanese zen garden, koi pond, Japanese maple trees, carefully arranged "
        "boulders, raked gravel patterns, bamboo, and stone lanterns"
    ),
    "Mediterranean": (
        "Mediterranean courtyard garden, terracotta planters, olive trees, lavender beds, "
        "warm limestone paving, and sun-drenched plaster walls"
    ),
    "Luxury Contemporary": (
        "luxury contemporary landscape, bespoke timber pergola, premium outdoor lounge "
        "furniture, warm architectural lighting, and layered evergreen planting"
    ),
    "Natural Cottage": (
        "English cottage garden, abundant colorful perennials, curved stone pathways, "
        "climbing vines, lush shrubs, and naturalistic woodland borders"
    ),
}

LIGHTING_MODIFIERS: dict[str, str] = {
    "Natural Daylight": "crisp natural midday daylight, soft realistic shadows, true-to-life botanical greens",
    "Golden Hour": "warm late-afternoon golden hour sunlight, long dramatic shadows, glowing foliage highlights",
    "Soft Twilight": "blue-hour twilight ambiance, warm recessed pathway bollards, glowing pergola lanterns and underwater pool lights",
    "Morning Mist": "soft diffused morning light, gentle atmospheric depth, fresh dewy foliage textures",
}

CAMERA_MODIFIERS: dict[str, str] = {
    "Preserve Reference View": "strictly preserve the camera perspective, framing, and proportions of the reference image",
    "Eye-Level Perspective": "eye-level architectural landscape photography perspective with natural human-scale depth",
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
        "Create a photorealistic, high-end professional landscape architecture visualization.",
        f"\nSELECTED LANDSCAPE STYLE:\n{style_description}",
        f"\nLIGHTING & ATMOSPHERE:\n{lighting_description}",
        f"\nCAMERA & COMPOSITION:\n{camera_description}",
    ]

    if analysis and analysis.strip():
        sections.append(f"\nORIGINAL SKETCH ANALYSIS:\n{analysis.strip()}")

    user_note = custom_prompt.strip() if custom_prompt else "Create a balanced, professionally landscaped outdoor sanctuary."
    sections.append(f"\nADDITIONAL USER INSTRUCTIONS:\n{user_note}")

    sections.append(
        "\nREQUIREMENTS:\n"
        "- Preserve the original garden boundaries and spatial arrangement.\n"
        "- Maintain existing pathways, water features, pergolas, bridges, and structures.\n"
        "- Render realistic botanical specimens, natural stone/timber materials, and water reflections.\n"
        "- High-resolution architectural landscape photography quality."
    )

    return "\n".join(sections)
