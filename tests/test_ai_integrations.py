from io import BytesIO
import os
from pathlib import Path
import tempfile
from unittest.mock import MagicMock, patch

_TEST_DB = Path(tempfile.gettempdir()) / "gardenforge_pytest_isolated.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"

from fastapi.testclient import TestClient
from PIL import Image

from ai_engine.config import BASE_DIR, get_ai_diagnostics
from ai_engine.gemini_service import VALID_ASSET_FOOTPRINTS, validate_extracted_scene
from ai_engine.image_generator import generate_cloudflare_image
from ai_engine.prompt_builder import summarize_scene_for_prompt
from backend.main import app


def test_env_example_and_safe_diagnostics(monkeypatch):
    assert (BASE_DIR / ".env.example").exists()
    monkeypatch.setenv("GEMINI_API_KEY", "super-secret-gemini-value")
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "cf-account-secret")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "cf-token-secret")

    diag = get_ai_diagnostics()
    serialized = str(diag)
    assert "super-secret-gemini-value" not in serialized
    assert "cf-account-secret" not in serialized
    assert "cf-token-secret" not in serialized
    assert diag["services"]["gemini"]["configured"] is True
    assert diag["services"]["cloudflare"]["configured"] is True

    with TestClient(app) as client:
        res = client.get("/api/ai/diagnostics")
        assert res.status_code == 200
        assert "super-secret-gemini-value" not in res.text


def test_validate_extracted_scene_sanitizes_types_bounds_and_overlaps():
    messy_payload = {
        "lotWidth": 20,
        "lotDepth": 20,
        "recommendedStyle": "NonExistentStyle",
        "items": [
            {"type": "swimming_pool", "label": "Main Pool", "x": 50, "z": -40, "scale": 9.0},
            {"type": "tree", "label": "Oak 1", "x": 0, "z": 0, "scale": 1.0},
            {"type": "tree_maple", "label": "Maple 2", "x": 0, "z": 0, "scale": 1.0},
            {"type": "unknown_spaceship", "label": "Bad Asset", "x": 2, "z": 2},
        ],
    }

    cleaned = validate_extracted_scene(messy_payload)
    assert cleaned["recommendedStyle"] == "Luxury Contemporary"
    assert cleaned["skippedCount"] == 1
    assert len(cleaned["items"]) == 3

    ids = {item["id"] for item in cleaned["items"]}
    assert len(ids) == 3

    for item in cleaned["items"]:
        assert item["type"] in VALID_ASSET_FOOTPRINTS
        assert -10 <= item["x"] <= 10
        assert -10 <= item["z"] <= 10
        assert 0.6 <= item["scale"] <= 2.2

    # Maple 2 should be shifted away from Oak 1 rather than overlapping at (0, 0)
    oak, maple = cleaned["items"][1], cleaned["items"][2]
    assert (oak["x"], oak["z"]) != (maple["x"], maple["z"])


def test_cloudflare_json_binary_and_error_handling(monkeypatch):
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "test-account")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "test-token")
    sketch = Image.new("RGB", (600, 600), color=(240, 240, 240))

    # 1. Binary image/png response support
    out_buf = BytesIO()
    Image.new("RGB", (1024, 1024), color=(50, 120, 70)).save(out_buf, format="PNG")
    mock_bin = MagicMock(
        status_code=200,
        headers={"content-type": "image/png"},
        content=out_buf.getvalue(),
    )
    with patch("ai_engine.image_generator.requests.post", return_value=mock_bin):
        img = generate_cloudflare_image(sketch, "Test garden", style="Modern Minimalist")
        assert img.size == (1024, 1024)

    # 2. HTTP 401 actionable error
    mock_401 = MagicMock(status_code=401, text="Unauthorized", headers={})
    mock_401.json.return_value = {"success": False, "errors": [{"message": "Invalid token"}]}
    with patch("ai_engine.image_generator.requests.post", return_value=mock_401):
        try:
            generate_cloudflare_image(sketch, "Test garden")
            assert False, "Expected RuntimeError for 401"
        except RuntimeError as exc:
            assert "authentication failed" in str(exc).lower()


def test_scene_prompt_and_sketch_endpoints(monkeypatch):
    prompt = summarize_scene_for_prompt(
        {
            "groundStyle": "lush_lawn",
            "sunElevation": 20,
            "items": [{"label": "Lap Pool"}, {"label": "Canopy Tree"}, {"label": "Canopy Tree"}],
        }
    )
    assert "Lap Pool" in prompt
    assert "2x Canopy Tree" in prompt
    assert "golden hour" in prompt

    img = Image.new("RGB", (64, 64), color=(230, 230, 230))
    buf = BytesIO()
    img.save(buf, format="PNG")

    with TestClient(app) as client:
        monkeypatch.setenv("GEMINI_API_KEY", "mock-key")
        with patch(
            "backend.routers.sketch.extract_scene_layout",
            return_value=validate_extracted_scene(
                {"lotWidth": 20, "lotDepth": 20, "items": [{"type": "pool", "x": 2, "z": 2}]}
            ),
        ):
            res = client.post(
                "/api/sketch/extract-3d",
                files={"file": ("sketch.png", buf.getvalue(), "image/png")},
            )
            assert res.status_code == 200
            assert res.json()["scene"]["items"][0]["type"] == "pool_rect"
