from io import BytesIO
import os
from pathlib import Path
import tempfile
from unittest.mock import patch

# Isolate test suite database before importing backend.main / backend.database
_TEST_DB = Path(tempfile.gettempdir()) / "gardenforge_pytest_isolated.db"
if _TEST_DB.exists():
    _TEST_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"

from fastapi.testclient import TestClient
from PIL import Image

from backend.main import app


def test_unified_app_endpoints_and_spa():
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        stats = client.get("/api/dashboard/stats")
        assert stats.status_code == 200
        data = stats.json()
        assert data["total_projects"] >= 3
        assert data["available_styles"] == 6

        samples = client.get("/api/sketch/samples")
        assert samples.status_code == 200
        assert len(samples.json()) == 3

        gallery = client.get("/api/gallery")
        assert gallery.status_code == 200
        assert len(gallery.json()) >= 1


def test_sketch_process_and_mocked_ai_render():
    img = Image.new("RGB", (64, 64), color=(220, 220, 220))
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    with TestClient(app) as client:
        proc = client.post(
            "/api/sketch/process",
            files={"file": ("test.png", buf.getvalue(), "image/png")},
            data={"method": "Edge Detection", "threshold1": "50", "threshold2": "150"},
        )
        assert proc.status_code == 200
        assert proc.json()["processed_data_url"].startswith("data:image/png;base64,")

        with patch(
            "backend.routers.render.generate_cloudflare_image",
            return_value=Image.new("RGB", (1024, 1024), color=(40, 110, 60)),
        ):
            render_res = client.post(
                "/api/render/generate",
                files={"file": ("test.png", buf.getvalue(), "image/png")},
                data={
                    "title": "Test Mocked Render",
                    "style": "Japanese Zen",
                    "lighting": "Golden Hour",
                    "source_type": "3d_snapshot",
                    "provider": "cloudflare",
                },
            )
            assert render_res.status_code == 200
            body = render_res.json()
            assert body["width"] == 1024
            assert body["height"] == 1024
            assert body["rendered_image_url"].startswith("/media/renders/")
            client.delete(f"/api/gallery/{body['id']}")
