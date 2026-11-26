import { create } from 'zustand';
import type { GardenScene, GenerationItem, SceneItem } from '../api/client';

export const DEFAULT_SCENE: GardenScene = {
  lotWidth: 20,
  lotDepth: 20,
  sunAzimuth: 55,
  sunElevation: 48,
  groundStyle: 'lush_lawn',
  items: [
    { id: 'house-init', type: 'house_patio', label: 'Garden Residence Patio', x: 0, z: -7.5, rotationY: 0, scale: 1.05 },
    { id: 'perg-init', type: 'pergola_lounge', label: 'Timber Pergola Lounge', x: -5.5, z: -5.0, rotationY: 0, scale: 1 },
    { id: 'pool-init', type: 'pool_rect', label: 'Lap Pool', x: 5.0, z: 0.5, rotationY: 0, scale: 1.05 },
    { id: 'tree-init', type: 'tree_deciduous', label: 'Specimen Canopy Tree', x: 6.2, z: -6.0, rotationY: 0.3, scale: 1.15 },
  ],
};

interface StudioState {
  activeProjectId: number | null;
  activeProjectTitle: string;
  // Sketch Studio -> AI Renderer / 3D handoff
  sketchDataUrl: string | null;
  processedSketchDataUrl: string | null;
  sketchFilename: string;
  geminiAnalysis: string;
  generatedPrompt: string;
  promptRevision: number;
  selectedStyle: string;
  selectedLighting: string;
  selectedCameraView: string;
  // 3D Editor -> AI Renderer handoff
  snapshot3DDataUrl: string | null;
  renderSourceMode: 'sketch' | 'processed' | '3d_snapshot';
  activeScene: GardenScene;
  latestRender: GenerationItem | null;

  setActiveProject: (id: number | null, title?: string, scene?: GardenScene) => void;
  setSketchContext: (payload: {
    sketchDataUrl?: string | null;
    processedSketchDataUrl?: string | null;
    sketchFilename?: string;
    geminiAnalysis?: string;
    generatedPrompt?: string;
  }) => void;
  setStyleSettings: (payload: {
    selectedStyle?: string;
    selectedLighting?: string;
    selectedCameraView?: string;
  }) => void;
  setSnapshot3D: (dataUrl: string | null, scenePrompt?: string) => void;
  setRenderSourceMode: (mode: 'sketch' | 'processed' | '3d_snapshot') => void;
  setActiveScene: (scene: GardenScene) => void;
  updateSceneItems: (items: SceneItem[]) => void;
  setLatestRender: (render: GenerationItem | null) => void;
}

const ACTIVE_PROJECT_KEY = 'gardenforge_active_project_id';

function readStoredProjectId(): number | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_PROJECT_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredProjectId(id: number | null) {
  try {
    if (id && id > 0) sessionStorage.setItem(ACTIVE_PROJECT_KEY, String(id));
    else sessionStorage.removeItem(ACTIVE_PROJECT_KEY);
  } catch {
    // ignore storage restriction
  }
}

let idCounter = 0;
export function createUniqueItemId(prefix: string): string {
  idCounter += 1;
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${idCounter}-${rand}`;
}

export const useStudioStore = create<StudioState>((set) => ({
  activeProjectId: readStoredProjectId(),
  activeProjectTitle: 'Untitled Garden Concept',
  sketchDataUrl: null,
  processedSketchDataUrl: null,
  sketchFilename: 'garden_sketch.png',
  geminiAnalysis: '',
  generatedPrompt: '',
  promptRevision: 0,
  selectedStyle: 'Luxury Contemporary',
  selectedLighting: 'Natural Daylight',
  selectedCameraView: 'Preserve Reference View',
  snapshot3DDataUrl: null,
  renderSourceMode: 'sketch',
  activeScene: DEFAULT_SCENE,
  latestRender: null,

  setActiveProject: (id, title, scene) => {
    writeStoredProjectId(id);
    set((s) => ({
      activeProjectId: id,
      activeProjectTitle: title ?? s.activeProjectTitle,
      activeScene:
        scene && Array.isArray(scene.items)
          ? { ...scene, items: scene.items.map((item) => ({ ...item })) }
          : s.activeScene,
    }));
  },

  setSketchContext: (payload) =>
    set((s) => ({
      ...s,
      ...payload,
      promptRevision:
        payload.generatedPrompt !== undefined ? s.promptRevision + 1 : s.promptRevision,
    })),
  setStyleSettings: (payload) => set((s) => ({ ...s, ...payload })),
  setSnapshot3D: (dataUrl, scenePrompt) =>
    set((s) => ({
      snapshot3DDataUrl: dataUrl,
      renderSourceMode: dataUrl ? '3d_snapshot' : 'sketch',
      generatedPrompt: scenePrompt !== undefined ? scenePrompt : s.generatedPrompt,
      promptRevision: scenePrompt !== undefined ? s.promptRevision + 1 : s.promptRevision,
    })),
  setRenderSourceMode: (mode) => set({ renderSourceMode: mode }),
  setActiveScene: (scene) => set({ activeScene: scene }),
  updateSceneItems: (items) =>
    set((s) => ({ activeScene: { ...s.activeScene, items } })),
  setLatestRender: (render) => set({ latestRender: render }),
}));
