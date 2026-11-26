"""SQLAlchemy ORM models for GardenForge AI."""

from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(64), default="Landscape Designer", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    projects: Mapped[list["Project"]] = relationship("Project", back_populates="owner", cascade="all, delete-orphan")
    generations: Mapped[list["DesignGeneration"]] = relationship("DesignGeneration", back_populates="owner", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    style: Mapped[str] = mapped_column(String(80), default="Luxury Contemporary", nullable=False)
    status: Mapped[str] = mapped_column(String(40), default="Active", nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    thumbnail_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    scene_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner: Mapped["User | None"] = relationship("User", back_populates="projects")
    generations: Mapped[list["DesignGeneration"]] = relationship(
        "DesignGeneration", back_populates="project", cascade="all, delete-orphan"
    )


class DesignGeneration(Base):
    __tablename__ = "design_generations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int | None] = mapped_column(ForeignKey("projects.id"), nullable=True)
    owner_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(180), default="Landscape Render", nullable=False)
    source_type: Mapped[str] = mapped_column(String(40), default="sketch", nullable=False)
    style: Mapped[str] = mapped_column(String(80), default="Modern Minimalist", nullable=False)
    lighting: Mapped[str] = mapped_column(String(80), default="Natural Daylight", nullable=False)
    provider: Mapped[str] = mapped_column(String(60), default="cloudflare-flux2-klein-9b", nullable=False)
    prompt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    gemini_analysis: Mapped[str] = mapped_column(Text, default="", nullable=False)
    source_image_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    rendered_image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    width: Mapped[int] = mapped_column(Integer, default=1024, nullable=False)
    height: Mapped[int] = mapped_column(Integer, default=1024, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    project: Mapped["Project | None"] = relationship("Project", back_populates="generations")
    owner: Mapped["User | None"] = relationship("User", back_populates="generations")
