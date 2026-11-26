import type { GardenScene, SceneItem } from '../../api/client';

export interface CatalogEntry {
  type: SceneItem['type'];
  label: string;
  category: 'Botanical' | 'Water' | 'Structures' | 'Hardscape';
  defaultScale: number;
  footprintRadius: number;
  summary: string;
}

export const GARDEN_CATALOG: CatalogEntry[] = [
  {
    type: 'tree_deciduous',
    label: 'Canopy Tree',
    category: 'Botanical',
    defaultScale: 1.1,
    footprintRadius: 1.9,
    summary: 'Branched hardwood shade tree',
  },
  {
    type: 'tree_palm',
    label: 'Palm Tree',
    category: 'Botanical',
    defaultScale: 1.1,
    footprintRadius: 1.6,
    summary: 'Curved trunk & arching fronds',
  },
  {
    type: 'tree_maple',
    label: 'Japanese Maple',
    category: 'Botanical',
    defaultScale: 1.0,
    footprintRadius: 1.7,
    summary: 'Layered crimson ornamental tree',
  },
  {
    type: 'shrub_round',
    label: 'Ornamental Shrub',
    category: 'Botanical',
    defaultScale: 1.0,
    footprintRadius: 0.95,
    summary: 'Multi-stem clipped foliage',
  },
  {
    type: 'flower_bed',
    label: 'Flower Border',
    category: 'Botanical',
    defaultScale: 1.0,
    footprintRadius: 1.85,
    summary: 'Stone-edged perennial blooms',
  },
  {
    type: 'planter_pot',
    label: 'Urn Planter',
    category: 'Botanical',
    defaultScale: 1.0,
    footprintRadius: 0.65,
    summary: 'Terracotta urn & agave',
  },

  {
    type: 'pool_rect',
    label: 'Lap Pool',
    category: 'Water',
    defaultScale: 1.0,
    footprintRadius: 4.3,
    summary: 'Travertine coping & mosaic basin',
  },
  {
    type: 'pond_lotus',
    label: 'Lotus Pond',
    category: 'Water',
    defaultScale: 1.1,
    footprintRadius: 2.8,
    summary: 'Boulder edge, lily pads & blooms',
  },
  {
    type: 'waterfall_wall',
    label: 'Waterfall Wall',
    category: 'Water',
    defaultScale: 1.0,
    footprintRadius: 2.4,
    summary: 'Stacked stone weir & basin',
  },

  {
    type: 'pergola_lounge',
    label: 'Pergola Lounge',
    category: 'Structures',
    defaultScale: 1.0,
    footprintRadius: 2.9,
    summary: 'Cedar rafters, deck & sofa set',
  },
  {
    type: 'gazebo',
    label: 'Hip-Roof Gazebo',
    category: 'Structures',
    defaultScale: 1.0,
    footprintRadius: 2.6,
    summary: 'Timber pavilion & bistro dining',
  },
  {
    type: 'bridge_arch',
    label: 'Arched Bridge',
    category: 'Structures',
    defaultScale: 1.0,
    footprintRadius: 1.7,
    summary: 'Curved timber deck & rails',
  },
  {
    type: 'bench_arbor',
    label: 'Vine Arbor Bench',
    category: 'Structures',
    defaultScale: 1.0,
    footprintRadius: 1.7,
    summary: 'Trellis arch, vines & bench',
  },
  {
    type: 'house_patio',
    label: 'House Glass Patio',
    category: 'Structures',
    defaultScale: 1.0,
    footprintRadius: 3.8,
    summary: 'Stucco facade & sliding glass',
  },

  {
    type: 'path_tile',
    label: 'Stone Paver',
    category: 'Hardscape',
    defaultScale: 1.0,
    footprintRadius: 0.85,
    summary: 'Architectural limestone slab',
  },
  {
    type: 'stepping_stone',
    label: 'Stepping Stone',
    category: 'Hardscape',
    defaultScale: 1.0,
    footprintRadius: 0.75,
    summary: 'Organic garden flagstone',
  },
  {
    type: 'bollard_light',
    label: 'Bollard Light',
    category: 'Hardscape',
    defaultScale: 1.0,
    footprintRadius: 0.5,
    summary: 'Warm architectural path light',
  },
  {
    type: 'boulder',
    label: 'Garden Boulder',
    category: 'Hardscape',
    defaultScale: 1.0,
    footprintRadius: 0.85,
    summary: 'Granite accent rock cluster',
  },
];

export const GROUND_COLORS: Record<string, { color: string; label: string }> = {
  lush_lawn: { color: '#4d7c43', label: 'Lush Lawn Turf' },
  natural_meadow: { color: '#5d8448', label: 'Natural Meadow' },
  zen_gravel: { color: '#cfc9bc', label: 'Zen Raked Gravel' },
  terracotta_courtyard: { color: '#c4a484', label: 'Limestone Courtyard' },
};

const FOOTPRINT_MAP: Record<string, number> = Object.fromEntries(
  GARDEN_CATALOG.map((e) => [e.type, e.footprintRadius])
);

export function getAssetFootprint(type: SceneItem['type']): number {
  return FOOTPRINT_MAP[type] ?? 1.2;
}

/**
 * Clamp (x, z) inside the garden lot boundaries with footprint-aware padding.
 */
export function clampToLot(
  scene: GardenScene,
  type: SceneItem['type'],
  scale: number,
  x: number,
  z: number
): { x: number; z: number } {
  const radius = getAssetFootprint(type) * (scale || 1);
  const pad = Math.min(2.4, Math.max(0.5, radius * 0.55));
  const halfW = Math.max(1, scene.lotWidth / 2 - pad);
  const halfD = Math.max(1, scene.lotDepth / 2 - pad);
  return {
    x: Number(Math.max(-halfW, Math.min(halfW, x)).toFixed(2)),
    z: Number(Math.max(-halfD, Math.min(halfD, z)).toFixed(2)),
  };
}

/**
 * Find the nearest non-overlapping (x, z) position inside the lot boundaries
 * so newly placed or duplicated items never stack unintentionally on existing objects.
 * If the lot is densely populated, picks the position with maximum clearance
 * instead of falling back to (0, 0).
 */
export function findNonOverlappingPosition(
  scene: GardenScene,
  type: SceneItem['type'],
  scale: number,
  preferredX = 0,
  preferredZ = 0,
  snapGrid = true
): { x: number; z: number } {
  const newRadius = getAssetFootprint(type) * scale;
  const pad = Math.min(2.4, Math.max(0.5, newRadius * 0.55));
  const halfW = Math.max(1, scene.lotWidth / 2 - pad);
  const halfD = Math.max(1, scene.lotDepth / 2 - pad);

  const snap = (v: number) => (snapGrid ? Math.round(v * 2) / 2 : Number(v.toFixed(2)));

  const computeOverlapPenalty = (cx: number, cz: number): number => {
    let maxPenalty = 0;
    for (const item of scene.items) {
      const existingRadius = getAssetFootprint(item.type) * (item.scale || 1);
      const factor =
        type === 'bridge_arch' && item.type === 'pond_lotus'
          ? 0.25
          : type === 'stepping_stone' || type === 'path_tile'
          ? 0.68
          : 0.88;
      const minDist = (newRadius + existingRadius) * factor;
      const dist = Math.hypot(cx - item.x, cz - item.z);
      if (dist < minDist) {
        maxPenalty = Math.max(maxPenalty, minDist - dist);
      }
    }
    return maxPenalty;
  };

  const start = clampToLot(scene, type, scale, snap(preferredX), snap(preferredZ));
  if (computeOverlapPenalty(start.x, start.z) === 0) {
    return start;
  }

  // Build candidate points across the entire valid lot sorted by distance from preferred point
  const step = snapGrid ? 1.0 : 0.75;
  const candidates: Array<{ x: number; z: number; distFromPref: number }> = [];
  for (let gx = -halfW; gx <= halfW + 0.001; gx += step) {
    for (let gz = -halfD; gz <= halfD + 0.001; gz += step) {
      const cx = snap(Math.max(-halfW, Math.min(halfW, gx)));
      const cz = snap(Math.max(-halfD, Math.min(halfD, gz)));
      candidates.push({
        x: cx,
        z: cz,
        distFromPref: Math.hypot(cx - start.x, cz - start.z),
      });
    }
  }
  candidates.sort((a, b) => a.distFromPref - b.distFromPref);

  let bestCandidate = start;
  let lowestPenalty = Infinity;

  for (const c of candidates) {
    const penalty = computeOverlapPenalty(c.x, c.z);
    if (penalty === 0) {
      return { x: c.x, z: c.z };
    }
    if (penalty < lowestPenalty - 0.05) {
      lowestPenalty = penalty;
      bestCandidate = { x: c.x, z: c.z };
    }
  }

  return bestCandidate;
}
