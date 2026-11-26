"""Unified configuration, secret loading, and safe AI diagnostics."""

from __future__ import annotations

import os
import tomllib
from functools import lru_cache
from pathlib import Path
from typing import Any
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
    if val and val.strip():
        return val.strip()
    toml_val = _load_streamlit_secrets().get(key)
    if toml_val and str(toml_val).strip():
        return str(toml_val).strip()
    return default


def _secret_source(key: str) -> str:
    """Return where a secret is configured ('env', 'secrets.toml', or 'missing') without exposing its value."""
    val = os.getenv(key)
    if val and val.strip():
        return "env"
    toml_val = _load_streamlit_secrets().get(key)
    if toml_val and str(toml_val).strip():
        return "secrets.toml"
    return "missing"


def get_ai_diagnostics() -> dict[str, Any]:
    """Return non-secret configuration diagnostics for Gemini, Cloudflare, and Replicate."""
    gemini_src = _secret_source("GEMINI_API_KEY")
    cf_id_src = _secret_source("CLOUDFLARE_ACCOUNT_ID")
    cf_tok_src = _secret_source("CLOUDFLARE_API_TOKEN")
    rep_src = _secret_source("REPLICATE_API_TOKEN")

    missing_required: list[str] = []
    if gemini_src == "missing":
        missing_required.append("GEMINI_API_KEY")
    if cf_id_src == "missing":
        missing_required.append("CLOUDFLARE_ACCOUNT_ID")
    if cf_tok_src == "missing":
        missing_required.append("CLOUDFLARE_API_TOKEN")

    return {
        "env_file_present": (BASE_DIR / ".env").exists(),
        "secrets_toml_present": (BASE_DIR / ".streamlit" / "secrets.toml").exists(),
        "missing_required": missing_required,
        "services": {
            "gemini": {
                "configured": gemini_src != "missing",
                "model": "gemini-2.5-flash",
                "source": gemini_src,
                "required_vars": ["GEMINI_API_KEY"],
                "missing_vars": [] if gemini_src != "missing" else ["GEMINI_API_KEY"],
            },
            "cloudflare": {
                "configured": cf_id_src != "missing" and cf_tok_src != "missing",
                "model": "@cf/black-forest-labs/flux-2-klein-9b",
                "sources": {
                    "CLOUDFLARE_ACCOUNT_ID": cf_id_src,
                    "CLOUDFLARE_API_TOKEN": cf_tok_src,
                },
                "required_vars": ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
                "missing_vars": [
                    name
                    for name, src in (
                        ("CLOUDFLARE_ACCOUNT_ID", cf_id_src),
                        ("CLOUDFLARE_API_TOKEN", cf_tok_src),
                    )
                    if src == "missing"
                ],
            },
            "replicate": {
                "configured": rep_src != "missing",
                "model": "jagilley/controlnet-scribble",
                "source": rep_src,
                "optional": True,
                "required_vars": ["REPLICATE_API_TOKEN"],
                "missing_vars": [] if rep_src != "missing" else ["REPLICATE_API_TOKEN"],
            },
        },
        "setup_instructions": (
            "Copy .env.example to .env in the project root and set GEMINI_API_KEY, "
            "CLOUDFLARE_ACCOUNT_ID, and CLOUDFLARE_API_TOKEN, then restart the server."
        ),
    }


GENERATED_DIR = BASE_DIR / "generated_designs"
UPLOADS_DIR = GENERATED_DIR / "uploads"
RENDERS_DIR = GENERATED_DIR / "renders"
ASSETS_DIR = BASE_DIR / "assets"
SAMPLES_DIR = ASSETS_DIR / "samples"
GALLERY_ASSETS_DIR = ASSETS_DIR / "gallery"
WEB_DIST_DIR = BASE_DIR / "web" / "dist"

for _dir in (GENERATED_DIR, UPLOADS_DIR, RENDERS_DIR, SAMPLES_DIR, GALLERY_ASSETS_DIR):
    _dir.mkdir(parents=True, exist_ok=True)
