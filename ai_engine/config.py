"""Unified configuration and secret loading for GardenForge AI."""

from __future__ import annotations

import os
import tomllib
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


@lru_cache(maxsize=1)
def _load_streamlit_secrets() -> dict[str, str]:
    """Read .streamlit/secrets.toml as a fallback when env vars are unset."""
    secrets_path = BASE_DIR / ".streamlit" / "secrets.toml"
    if not secrets_path.exists():
        return {}
    try:
        with open(secrets_path, "rb") as handle:
            data = tomllib.load(handle)
        return {str(k): str(v) for k, v in data.items() if isinstance(v, (str, int, float))}
    except Exception:
        return {}


def get_secret(key: str, default: str | None = None) -> str | None:
    """Resolve a credential from environment variables first, then secrets.toml."""
    val = os.getenv(key)
    if val:
        return val
    return _load_streamlit_secrets().get(key, default)


GENERATED_DIR = BASE_DIR / "generated_designs"
UPLOADS_DIR = GENERATED_DIR / "uploads"
RENDERS_DIR = GENERATED_DIR / "renders"
ASSETS_DIR = BASE_DIR / "assets"
SAMPLES_DIR = ASSETS_DIR / "samples"
GALLERY_ASSETS_DIR = ASSETS_DIR / "gallery"
WEB_DIST_DIR = BASE_DIR / "web" / "dist"

for _dir in (GENERATED_DIR, UPLOADS_DIR, RENDERS_DIR, SAMPLES_DIR, GALLERY_ASSETS_DIR):
    _dir.mkdir(parents=True, exist_ok=True)
