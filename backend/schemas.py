"""Pydantic request and response schemas for GardenForge AI."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    name: str = Field(..., min_length=1, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    name: str
    role: str


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    style: str = "Luxury Contemporary"
    status: str = "Active"
    description: str = ""
    thumbnail_url: str = ""
    scene_json: dict[str, Any] = Field(default_factory=dict)


class ProjectUpdate(BaseModel):
    title: str | None = None
    style: str | None = None
    status: str | None = None
    description: str | None = None
    thumbnail_url: str | None = None
    scene_json: dict[str, Any] | None = None


class SceneSaveRequest(BaseModel):
    scene_json: dict[str, Any]
    thumbnail_data_url: str | None = None


class ProjectOut(BaseModel):
    id: int
    title: str
    style: str
    status: str
    description: str
    thumbnail_url: str
    scene_json: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class DashboardStatsOut(BaseModel):
    total_projects: int
    total_renders: int
    saved_scenes: int
    available_styles: int
    cloudflare_ready: bool
    gemini_ready: bool
    recent_projects: list[ProjectOut]
    recent_renders: list["GenerationOut"]


class PromptBuildRequest(BaseModel):
    analysis: str = ""
    style: str = "Modern Minimalist"
    custom_prompt: str = ""
    lighting: str = "Natural Daylight"
    camera_view: str = "Preserve Reference View"


class GenerationOut(BaseModel):
    id: int
    project_id: int | None
    title: str
    source_type: str
    style: str
    lighting: str
    provider: str
    prompt: str
    gemini_analysis: str
    source_image_url: str
    rendered_image_url: str
    width: int
    height: int
    created_at: datetime
