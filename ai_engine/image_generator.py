"""Image generation providers: Cloudflare Workers AI (FLUX.2 Klein 9B) & Replicate."""

from __future__ import annotations

import base64
from io import BytesIO

import requests
from PIL import Image, ImageOps

from ai_engine.config import get_secret
from ai_engine.model_loader import get_replicate_client
from ai_engine.prompt_builder import build_prompt

CLOUDFLARE_MODEL_ID = "@cf/black-forest-labs/flux-2-klein-9b"
REPLICATE_MODEL_VERSION = "435061a1b5a4c1e26740464bf786efdfa9cb3a3ac488595a2de23e143fdb0117"


def is_cloudflare_configured() -> bool:
    """Return True when Cloudflare Workers AI credentials are available."""
    return bool(get_secret("CLOUDFLARE_ACCOUNT_ID") and get_secret("CLOUDFLARE_API_TOKEN"))


def is_replicate_configured() -> bool:
    """Return True when Replicate token is available."""
    return bool(get_secret("REPLICATE_API_TOKEN"))


def _parse_cloudflare_error(response: requests.Response) -> str:
    status = response.status_code
    try:
        detail = response.json()
    except Exception:
        detail = response.text[:600]

    if status in (401, 403):
        return (
            f"Cloudflare authentication failed ({status}). Verify CLOUDFLARE_API_TOKEN has "
            f"'Workers AI: Read & Edit' permissions. Details: {detail}"
        )
    if status == 404:
        return (
            f"Cloudflare endpoint not found (404). Verify CLOUDFLARE_ACCOUNT_ID is correct. Details: {detail}"
        )
    if status == 429:
        return f"Cloudflare rate limit exceeded (429). Please retry in a moment. Details: {detail}"
    return f"Cloudflare API error ({status}): {detail}"


def generate_cloudflare_image(
    sketch: Image.Image,
    prompt: str,
    style: str = "Modern Minimalist",
    lighting: str = "Natural Daylight",
    camera_view: str = "Preserve Reference View",
    analysis: str = "",
    guidance: float = 4.5,
    width: int = 1024,
    height: int = 1024,
) -> Image.Image:
    """Transform a sketch or 3D snapshot using Cloudflare FLUX.2 Klein 9B."""
    account_id = get_secret("CLOUDFLARE_ACCOUNT_ID")
    api_token = get_secret("CLOUDFLARE_API_TOKEN")

    if not account_id or not api_token:
        raise ValueError(
            "Cloudflare credentials (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN) "
            "are missing from .env or .streamlit/secrets.toml."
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

    full_prompt = build_prompt(
        analysis=analysis,
        style=style,
        custom_prompt=prompt,
        lighting=lighting,
        camera_view=camera_view,
    )

    data = {
        "prompt": full_prompt,
        "width": str(int(width)),
        "height": str(int(height)),
        "guidance": str(float(guidance)),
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

    try:
        response = requests.post(
            endpoint,
            headers=headers,
            data=data,
            files=files,
            timeout=300,
        )
    except requests.Timeout as exc:
        raise RuntimeError("Cloudflare Workers AI request timed out after 300s.") from exc
    except requests.RequestException as exc:
        raise RuntimeError(f"Failed to reach Cloudflare Workers AI: {exc}") from exc

    if response.status_code != 200:
        raise RuntimeError(_parse_cloudflare_error(response))

    content_type = (response.headers.get("content-type") or "").lower()

    # Handle direct binary image responses (image/png, image/jpeg, image/webp)
    if content_type.startswith("image/"):
        if not response.content:
            raise RuntimeError("Cloudflare returned an empty binary image response.")
        try:
            return Image.open(BytesIO(response.content)).convert("RGB")
        except Exception as exc:
            raise RuntimeError(f"Cloudflare returned unreadable image bytes: {exc}") from exc

    # Standard Workers AI JSON response with base64 `result.image`
    try:
        result = response.json()
    except ValueError as exc:
        raise RuntimeError(
            f"Unexpected non-JSON response from Cloudflare ({content_type or 'unknown'}): "
            f"{response.text[:400]}"
        ) from exc

    if not result.get("success", True):
        raise RuntimeError(f"Cloudflare Workers AI failure: {result.get('errors', result)}")

    image_data = result.get("result", {}).get("image")
    if not image_data or not isinstance(image_data, str):
        raise RuntimeError(f"No generated image returned by Cloudflare. Response keys: {list(result.keys())}")

    if image_data.startswith("data:image/") and "," in image_data:
        image_data = image_data.split(",", 1)[1]

    try:
        generated_bytes = base64.b64decode(image_data)
        return Image.open(BytesIO(generated_bytes)).convert("RGB")
    except Exception as exc:
        raise RuntimeError(f"Failed to decode generated image from Cloudflare: {exc}") from exc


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
