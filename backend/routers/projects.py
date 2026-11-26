"""Projects, 3D scene persistence, and live dashboard statistics router."""

from __future__ import annotations

import base64
import json
import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ai_engine.config import UPLOADS_DIR, get_secret
from ai_engine.image_generator import is_cloudflare_configured
from ai_engine.prompt_builder import STYLE_PROMPTS
from backend.auth import get_current_user_optional
from backend.database import get_db
from backend.schemas import (
    DashboardStatsOut,
    GenerationOut,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    SceneSaveRequest,
)
from database.models import DesignGeneration, Project, User

router = APIRouter(prefix="/api", tags=["projects"])


def _serialize_project(project: Project) -> ProjectOut:
    try:
        scene = json.loads(project.scene_json) if project.scene_json else {}
    except json.JSONDecodeError:
        scene = {}
    return ProjectOut(
        id=project.id,
        title=project.title,
        style=project.style,
        status=project.status,
        description=project.description,
        thumbnail_url=project.thumbnail_url,
        scene_json=scene,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _serialize_generation(gen: DesignGeneration) -> GenerationOut:
    return GenerationOut(
        id=gen.id,
        project_id=gen.project_id,
        title=gen.title,
        source_type=gen.source_type,
        style=gen.style,
        lighting=gen.lighting,
        provider=gen.provider,
        prompt=gen.prompt,
        gemini_analysis=gen.gemini_analysis,
        source_image_url=gen.source_image_url,
        rendered_image_url=gen.rendered_image_url,
        width=gen.width,
        height=gen.height,
        created_at=gen.created_at,
    )


@router.get("/dashboard/stats", response_model=DashboardStatsOut)
def dashboard_stats(db: Session = Depends(get_db)):
    total_projects = db.scalar(select(func.count(Project.id))) or 0
    total_renders = db.scalar(select(func.count(DesignGeneration.id))) or 0
    saved_scenes = db.scalar(
        select(func.count(Project.id)).where(Project.scene_json != "{}")
    ) or 0

    recent_projects = db.scalars(
        select(Project).order_by(desc(Project.updated_at)).limit(6)
    ).all()
    recent_renders = db.scalars(
        select(DesignGeneration).order_by(desc(DesignGeneration.created_at)).limit(6)
    ).all()

    return DashboardStatsOut(
        total_projects=total_projects,
        total_renders=total_renders,
        saved_scenes=saved_scenes,
        available_styles=len(STYLE_PROMPTS),
        cloudflare_ready=is_cloudflare_configured(),
        gemini_ready=bool(get_secret("GEMINI_API_KEY")),
        recent_projects=[_serialize_project(p) for p in recent_projects],
        recent_renders=[_serialize_generation(g) for g in recent_renders],
    )


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    projects = db.scalars(select(Project).order_by(desc(Project.updated_at))).all()
    return [_serialize_project(p) for p in projects]


@router.post("/projects", response_model=ProjectOut)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_current_user_optional),
):
    project = Project(
        owner_id=user.id if user else None,
        title=payload.title.strip(),
        style=payload.style,
        status=payload.status,
        description=payload.description,
        thumbnail_url=payload.thumbnail_url,
        scene_json=json.dumps(payload.scene_json or {}),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return _serialize_project(project)


@router.patch("/projects/{project_id}", response_model=ProjectOut)
def update_project(project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    if payload.title is not None:
        project.title = payload.title.strip()
    if payload.style is not None:
        project.style = payload.style
    if payload.status is not None:
        project.status = payload.status
    if payload.description is not None:
        project.description = payload.description
    if payload.thumbnail_url is not None:
        project.thumbnail_url = payload.thumbnail_url
    if payload.scene_json is not None:
        project.scene_json = json.dumps(payload.scene_json)
    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.put("/projects/{project_id}/scene", response_model=ProjectOut)
def save_project_scene(project_id: int, payload: SceneSaveRequest, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    project.scene_json = json.dumps(payload.scene_json)

    if payload.thumbnail_data_url and payload.thumbnail_data_url.startswith("data:image/"):
        try:
            _, b64_part = payload.thumbnail_data_url.split(",", 1)
            raw = base64.b64decode(b64_part)
            filename = f"scene_{project_id}_{uuid.uuid4().hex[:8]}.png"
            out_path = UPLOADS_DIR / filename
            out_path.write_bytes(raw)
            project.thumbnail_url = f"/media/uploads/{filename}"
        except Exception:
            pass

    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.delete("/projects/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    db.delete(project)
    db.commit()
    return {"deleted": True, "id": project_id}
