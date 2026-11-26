"""Database engine, session management, and rich demo project seeding."""

from __future__ import annotations

import json
import os
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker, Session

from ai_engine.config import BASE_DIR
from database.models import Base, DesignGeneration, Project

DEFAULT_DB_PATH = BASE_DIR / "gardenforge.db"
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH.as_posix()}")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


def get_db():
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _preset_poolside_pergola_scene() -> dict:
    """3D layout matching the top-down poolside pergola reference sketch."""
    items = [
        {"id": "house-1", "type": "house_patio", "label": "Glass Patio Wall", "x": 0.0, "z": -7.5, "rotationY": 0, "scale": 1.1},
        {"id": "perg-1", "type": "pergola_lounge", "label": "Timber Pergola Lounge", "x": -5.8, "z": -5.5, "rotationY": 0, "scale": 1.05},
        {"id": "pool-1", "type": "pool_rect", "label": "Lap Pool", "x": 5.2, "z": 0.5, "rotationY": 0, "scale": 1.1},
        {"id": "tree-1", "type": "tree_deciduous", "label": "Canopy Tree", "x": 6.4, "z": -6.2, "rotationY": 0.4, "scale": 1.15},
        {"id": "bed-1", "type": "flower_bed", "label": "Corner Floral Bed", "x": 6.5, "z": -4.6, "rotationY": 0, "scale": 1.0},
        {"id": "bed-2", "type": "flower_bed", "label": "West Border Bed", "x": -7.8, "z": 1.2, "rotationY": 1.57, "scale": 1.35},
        {"id": "bed-3", "type": "flower_bed", "label": "South Entry Bed L", "x": -5.2, "z": 7.4, "rotationY": 0, "scale": 1.25},
        {"id": "bed-4", "type": "flower_bed", "label": "South Entry Bed R", "x": 5.2, "z": 7.4, "rotationY": 0, "scale": 1.25},
        {"id": "pot-1", "type": "planter_pot", "label": "Patio Planter L", "x": -2.4, "z": -5.6, "rotationY": 0, "scale": 1.0},
        {"id": "pot-2", "type": "planter_pot", "label": "Patio Planter R", "x": 2.4, "z": -5.6, "rotationY": 0, "scale": 1.0},
    ]
    for idx, z_pos in enumerate([-3.6, -2.0, -0.4, 1.2, 2.8, 4.4, 6.0]):
        items.append({
            "id": f"step-{idx+1}",
            "type": "path_tile",
            "label": f"Stepping Paver {idx+1}",
            "x": 0.6,
            "z": z_pos,
            "rotationY": 0,
            "scale": 1.0,
        })
    return {
        "lotWidth": 20,
        "lotDepth": 20,
        "sunAzimuth": 45,
        "sunElevation": 52,
        "groundStyle": "lush_lawn",
        "items": items,
    }


def _preset_courtyard_waterfall_scene() -> dict:
    """3D layout matching the contemporary courtyard waterfall reference sketch."""
    items = [
        {"id": "house-1", "type": "house_patio", "label": "Residence Veranda", "x": -7.2, "z": 0.5, "rotationY": 1.57, "scale": 1.15},
        {"id": "wf-1", "type": "waterfall_wall", "label": "Stacked-Stone Waterfall", "x": 0.0, "z": -7.4, "rotationY": 0, "scale": 1.15},
        {"id": "perg-1", "type": "pergola_lounge", "label": "Corner Pergola Pavilion", "x": 5.4, "z": -3.2, "rotationY": -0.35, "scale": 1.05},
        {"id": "tree-1", "type": "tree_deciduous", "label": "Shade Tree West", "x": -4.6, "z": -6.8, "rotationY": 0.2, "scale": 1.25},
        {"id": "tree-2", "type": "tree_deciduous", "label": "Shade Tree East", "x": 6.4, "z": -6.8, "rotationY": 1.1, "scale": 1.2},
        {"id": "pot-1", "type": "planter_pot", "label": "Waterfall Urn L", "x": -2.4, "z": -6.8, "rotationY": 0, "scale": 1.0},
        {"id": "pot-2", "type": "planter_pot", "label": "Waterfall Urn R", "x": 2.4, "z": -6.8, "rotationY": 0, "scale": 1.0},
        {"id": "light-1", "type": "bollard_light", "label": "Path Bollard SW", "x": -4.2, "z": 5.8, "rotationY": 0, "scale": 1.0},
        {"id": "light-2", "type": "bollard_light", "label": "Path Bollard SE", "x": 5.5, "z": 5.5, "rotationY": 0, "scale": 1.0},
        {"id": "light-3", "type": "bollard_light", "label": "Pergola Bollard", "x": 4.2, "z": 1.2, "rotationY": 0, "scale": 1.0},
        {"id": "rock-1", "type": "boulder", "label": "Accent Boulder", "x": 6.0, "z": 1.8, "rotationY": 0.5, "scale": 1.1},
        {"id": "bed-1", "type": "flower_bed", "label": "Entry Planting L", "x": -4.5, "z": 5.2, "rotationY": 0.3, "scale": 1.1},
        {"id": "bed-2", "type": "flower_bed", "label": "Entry Planting R", "x": 6.2, "z": 4.2, "rotationY": -0.4, "scale": 1.05},
    ]
    curve_pts = [(-1.0, 5.2), (0.0, 3.8), (1.1, 2.3), (2.2, 0.9), (3.2, -0.5), (4.1, -1.7)]
    for idx, (cx, cz) in enumerate(curve_pts):
        items.append({
            "id": f"cstone-{idx+1}",
            "type": "path_tile",
            "label": f"Courtyard Paver {idx+1}",
            "x": cx,
            "z": cz,
            "rotationY": 0.25,
            "scale": 0.95,
        })
    return {
        "lotWidth": 20,
        "lotDepth": 20,
        "sunAzimuth": 125,
        "sunElevation": 38,
        "groundStyle": "lush_lawn",
        "items": items,
    }


def _preset_lotus_bridge_gazebo_scene() -> dict:
    """3D layout matching the traditional lotus pond, bridge & gazebo reference sketch."""
    items = [
        {"id": "gaz-1", "type": "gazebo", "label": "Rear Hip-Roof Gazebo", "x": 2.4, "z": -6.5, "rotationY": 0, "scale": 1.1},
        {"id": "arbor-1", "type": "bench_arbor", "label": "Vine Arbor & Bench", "x": -5.6, "z": -0.5, "rotationY": 0.55, "scale": 1.05},
        {"id": "pond-1", "type": "pond_lotus", "label": "Stone Lotus Pond", "x": 4.2, "z": 3.4, "rotationY": 0, "scale": 1.2},
        {"id": "bridge-1", "type": "bridge_arch", "label": "Arched Wooden Bridge", "x": 4.2, "z": 1.6, "rotationY": 0.1, "scale": 1.05},
        {"id": "tree-1", "type": "tree_maple", "label": "Specimen Canopy Tree", "x": 7.0, "z": -4.8, "rotationY": 0.7, "scale": 1.35},
        {"id": "tree-2", "type": "tree_deciduous", "label": "Midground Tree", "x": -1.8, "z": -6.2, "rotationY": 0, "scale": 1.0},
        {"id": "shrub-1", "type": "shrub_round", "label": "Pondside Shrub 1", "x": 0.4, "z": 2.5, "rotationY": 0, "scale": 1.0},
        {"id": "shrub-2", "type": "shrub_round", "label": "Pondside Shrub 2", "x": 5.5, "z": 6.6, "rotationY": 0, "scale": 1.05},
        {"id": "bed-1", "type": "flower_bed", "label": "Foreground Border", "x": -6.2, "z": 6.4, "rotationY": 0.2, "scale": 1.1},
    ]
    winding = [(-2.4, 7.2), (-2.1, 5.4), (-1.7, 3.6), (-1.2, 1.8), (-0.7, 0.0), (-0.3, -1.8), (0.3, -3.5), (1.1, -4.9)]
    for idx, (wx, wz) in enumerate(winding):
        items.append({
            "id": f"wstone-{idx+1}",
            "type": "stepping_stone",
            "label": f"Garden Stone {idx+1}",
            "x": wx,
            "z": wz,
            "rotationY": 0,
            "scale": 1.05,
        })
    return {
        "lotWidth": 20,
        "lotDepth": 20,
        "sunAzimuth": 65,
        "sunElevation": 46,
        "groundStyle": "natural_meadow",
        "items": items,
    }


def init_db() -> None:
    """Create tables if needed and seed initial workspace templates & gallery sample."""
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        has_projects = db.scalar(select(Project.id).limit(1))
        if not has_projects:
            p1 = Project(
                title="Modern Poolside Pergola Courtyard",
                style="Luxury Contemporary",
                status="Completed",
                description="Top-down architectural courtyard featuring a lap pool, slatted timber pergola lounge, and symmetrical border plantings.",
                thumbnail_url="/media/gallery/GardenForge_HD_1024.png",
                scene_json=json.dumps(_preset_poolside_pergola_scene()),
            )
            p2 = Project(
                title="Waterfall & Timber Lounge Sanctuary",
                style="Modern Minimalist",
                status="In Progress",
                description="Contemporary residential backyard with stacked-stone water wall, curved pavers, bollard path lighting, and corner pergola.",
                thumbnail_url="/media/samples/sketch_courtyard_waterfall.jpg",
                scene_json=json.dumps(_preset_courtyard_waterfall_scene()),
            )
            p3 = Project(
                title="Lotus Pond, Bridge & Gazebo Retreat",
                style="Natural Cottage",
                status="Concept Ready",
                description="Romantic sanctuary pairing a vine-draped arbor bench, winding stepping stones, arched timber bridge, and rear gazebo.",
                thumbnail_url="/media/samples/sketch_bridge_gazebo.jpg",
                scene_json=json.dumps(_preset_lotus_bridge_gazebo_scene()),
            )
            db.add_all([p1, p2, p3])
            db.flush()

            has_generations = db.scalar(select(DesignGeneration.id).limit(1))
            if not has_generations:
                db.add(
                    DesignGeneration(
                        project_id=p1.id,
                        title="Poolside Courtyard Concept (FLUX.2 Klein 9B)",
                        source_type="sketch",
                        style="Luxury Contemporary",
                        lighting="Natural Daylight",
                        provider="cloudflare-flux2-klein-9b",
                        prompt="Transform the poolside pergola garden sketch into a photorealistic contemporary landscape visualization with timber pergola, swimming pool, stone walkway, and manicured greenery.",
                        gemini_analysis="Structured top-down residential courtyard featuring a cantilevered pergola lounge on the northwest corner, linear stone pavers leading from entry piers, a rectangular pool to the east, and layered perimeter botanical beds.",
                        source_image_url="/media/samples/sketch_topdown_pool.jpg",
                        rendered_image_url="/media/gallery/GardenForge_HD_1024.png",
                        width=1024,
                        height=1024,
                    )
                )
            db.commit()
    finally:
        db.close()
