"""Image generation providers: Cloudflare Workers AI (FLUX.2 Klein 9B) & Replicate."""

from __future__ import annotations

import base64
from io import BytesIO

import requests
from PIL import Image, ImageOps

from ai_engine.config import get_secret
from ai_engine.model_loader import get_replicate_client
from ai_engine.prompt_builder import STYLE_PROMPTS, build_prompt

CLOUDFLARE_MODEL_ID = "@cf/black-forest-labs/flux-2-klein-9b"
REPLICATE_MODEL_VERSION = "435061a1b5a4c1e26740464bf786efdfa9cb3a3ac488595a2de23e143fdb0117"


def is_cloudflare_configured() -> bool:
    """Return True when Cloudflare Workers AI credentials are available."""
    return bool(get_secret("CLOUDFLARE_ACCOUNT_ID") and get_secret("CLOUDFLARE_API_TOKEN"))


def is_replicate_configured() -> bool:
    """Return True when Replicate token is available."""
    return bool(get_secret("REPLICATE_API_TOKEN"))


def generate_cloudflare_image(
    sketch: Image.Image,
    prompt: str,
    style: str = "Modern Minimalist",
    lighting: str = "Natural Daylight",
    camera_view: str = "Preserve Reference View",
    analysis: str = "",
    guidance: float = 4.0,
    width: int = 1024,
    height: int = 1024,
) -> Image.Image:
    """Transform a sketch or 3D snapshot using Cloudflare FLUX.2 Klein 9B."""
    account_id = get_secret("CLOUDFLARE_ACCOUNT_ID")
    api_token = get_secret("CLOUDFLARE_API_TOKEN")

    if not account_id or not api_token:
        raise ValueError(
            "Cloudflare credentials (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN) "
            "are missing from .env or secrets.toml."
        )

    endpoint = (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{account_id}/ai/run/{CLOUDFLARE_MODEL_ID}"
    )

    # Cloudflare Workers AI requires reference images smaller than 512 x 512.
    prepared = ImageOps.exif_transpose(sketch).convert("RGB")
    prepared.thumbnail((511, 511), Image.Resampling.LANCZOS)

    image_buffer = BytesIO()
    prepared.save(image_buffer, format="PNG")
    image_bytes = image_buffer.getvalue()

    style_desc = STYLE_PROMPTS.get(style, STYLE_PROMPTS["Modern Minimalist"])

    if analysis.strip() or lighting != "Natural Daylight" or camera_view != "Preserve Reference View":
        full_prompt = build_prompt(
            analysis=analysis,
            style=style,
            custom_prompt=prompt,
            lighting=lighting,
            camera_view=camera_view,
        )
    else:
        full_prompt = f"""
        Transform the supplied garden sketch or 3D viewport layout into a premium,
        photorealistic landscape architecture visualization.

        SELECTED STYLE:
        {style_desc}

        USER REQUIREMENTS:
        {prompt.strip() if prompt.strip() else "Create a beautiful, professionally landscaped garden."}

        REFERENCE IMAGE INSTRUCTIONS:
        Use the uploaded reference image as the primary spatial guide.
        Preserve its garden boundaries, overall composition,
        pathways, pond or pool positions, bridges, seating areas,
        buildings and visible structures.

        Do not invent a completely different garden.
        Do not remove major structures from the reference.
        Add realistic materials, detailed healthy vegetation,
        natural water, realistic grass and professional lighting.

        VISUAL QUALITY:
        High-end architectural landscape photography,
        natural daylight, realistic shadows, balanced colors,
        detailed textures and professional visualization.
        """

    data = {
        "prompt": full_prompt,
        "width": str(int(width)),
        "height": str(int(height)),
        "guidance": str(guidance),
    }

    files = {
        "input_image_0": (
            "garden_sketch.png",
            image_bytes,
            "image/png",
        )
    }

    headers = {
        "Authorization": f"Bearer {api_token}",
    }

    response = requests.post(
        endpoint,
        headers=headers,
        data=data,
        files=files,
        timeout=300,
    )

    if response.status_code != 200:
        try:
            detail = response.json()
        except Exception:
            detail = response.text[:1000]
        raise RuntimeError(f"Cloudflare API error ({response.status_code}): {detail}")

    result = response.json()
    if not result.get("success", True):
        raise RuntimeError(str(result.get("errors", result)))

    image_data = result.get("result", {}).get("image")
    if not image_data:
        raise RuntimeError(f"No generated image returned. Response: {result}")

    generated_bytes = base64.b64decode(image_data)
    return Image.open(BytesIO(generated_bytes)).convert("RGB")


def generate_landscape(
    sketch: Image.Image,
    prompt: str,
    image_resolution: str = "512",
    ddim_steps: int = 20,
    scale: float = 9,
) -> Image.Image:
    """Legacy Replicate ControlNet-Scribble image generator."""
    client = get_replicate_client()

    image_buffer = BytesIO()
    sketch.convert("RGB").save(image_buffer, format="PNG")
    image_buffer.seek(0)
    image_buffer.name = "garden_sketch.png"

    try:
        output = client.run(
            f"jagilley/controlnet-scribble:{REPLICATE_MODEL_VERSION}",
            input={
                "image": image_buffer,
                "prompt": prompt,
                "image_resolution": str(image_resolution),
                "ddim_steps": int(ddim_steps),
                "scale": float(scale),
                "num_samples": "1",
                "eta": 0,
                "a_prompt": "best quality, extremely detailed, photorealistic landscape architecture",
                "n_prompt": (
                    "low quality, blurry, distorted geometry, "
                    "poor composition, unrealistic vegetation"
                ),
            },
        )

        if not output:
            raise RuntimeError("No image was returned.")

        result = output[0]
        if hasattr(result, "read"):
            image_bytes = result.read()
        else:
            resp = requests.get(str(result), timeout=120)
            resp.raise_for_status()
            image_bytes = resp.content

        return Image.open(BytesIO(image_bytes)).convert("RGB")

    except Exception as error:
        raise RuntimeError(f"Landscape generation failed: {error}") from error
