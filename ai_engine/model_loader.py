"""Legacy Replicate configuration helper (kept for optional fallback support)."""

from __future__ import annotations

from ai_engine.config import get_secret

MODEL_NAME = "jagilley/controlnet-scribble"


def get_replicate_client():
    """Instantiate a Replicate client when REPLICATE_API_TOKEN and replicate pkg exist."""
    try:
        import replicate
    except ImportError as exc:
        raise RuntimeError(
            "Optional 'replicate' package is not installed. "
            "Use Cloudflare FLUX.2 Klein 9B or install replicate."
        ) from exc

    token = get_secret("REPLICATE_API_TOKEN")
    if not token:
        raise ValueError("Replicate API token is missing. Check your .env file.")

    return replicate.Client(api_token=token)


def check_model_configuration() -> tuple[bool, str]:
    """Check whether Replicate credentials and SDK are configured."""
    try:
        get_replicate_client()
        return True, "Replicate AI model configuration is ready."
    except Exception as error:
        return False, str(error)
