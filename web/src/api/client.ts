export interface SceneItem {
  id: string;
  type:
    | 'tree_deciduous'
    | 'tree_palm'
    | 'tree_maple'
    | 'shrub_round'
    | 'flower_bed'
    | 'pool_rect'
    | 'pond_lotus'
    | 'waterfall_wall'
    | 'pergola_lounge'
    | 'gazebo'
    | 'bridge_arch'
    | 'house_patio'
    | 'bench_arbor'
    | 'stepping_stone'
    | 'path_tile'
    | 'bollard_light'
    | 'planter_pot'
    | 'boulder';
  label: string;
  x: number;
  z: number;
  rotationY: number;
  scale: number;
}

export interface GardenScene {
  lotWidth: number;
  lotDepth: number;
  sunAzimuth: number;
  sunElevation: number;
  groundStyle: 'lush_lawn' | 'natural_meadow' | 'zen_gravel' | 'terracotta_courtyard';
  items: SceneItem[];
}

export interface Project {
  id: number;
  title: string;
  style: string;
  status: string;
  description: string;
  thumbnail_url: string;
  scene_json: GardenScene;
  created_at: string;
  updated_at: string;
}

export interface GenerationItem {
  id: number;
  project_id: number | null;
  title: string;
  source_type: string;
  style: string;
  lighting: string;
  provider: string;
  prompt: string;
  gemini_analysis: string;
  source_image_url: string;
  rendered_image_url: string;
  width: number;
  height: number;
  created_at: string;
}

export interface DashboardStats {
  total_projects: number;
  total_renders: number;
  saved_scenes: number;
  available_styles: number;
  cloudflare_ready: boolean;
  gemini_ready: boolean;
  recent_projects: Project[];
  recent_renders: GenerationItem[];
}

export interface SampleSketch {
  id: string;
  title: string;
  category: string;
  filename: string;
  url: string;
  recommendedStyle: string;
}

export interface SketchOptions {
  processing_methods: string[];
  styles: string[];
  lighting_options: string[];
  camera_views: string[];
}

export interface RenderProvider {
  id: string;
  name: string;
  configured: boolean;
  default: boolean;
  resolution: string;
}

export interface AIDiagnostics {
  env_file_present: boolean;
  secrets_toml_present: boolean;
  missing_required: string[];
  services: {
    gemini: {
      configured: boolean;
      model: string;
      source: string;
      missing_vars: string[];
    };
    cloudflare: {
      configured: boolean;
      model: string;
      sources: Record<string, string>;
      missing_vars: string[];
    };
    replicate: {
      configured: boolean;
      model: string;
      source: string;
      optional?: boolean;
      missing_vars: string[];
    };
  };
  setup_instructions: string;
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('gardenforge_token');
  const headers = new Headers(init?.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.detail || data.message || message;
    } catch {
      const txt = await res.text();
      if (txt) message = txt.slice(0, 300);
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getHealth: () => apiFetch<{ status: string; frontend_built: boolean }>('/api/health'),
  getDashboardStats: () => apiFetch<DashboardStats>('/api/dashboard/stats'),
  listProjects: () => apiFetch<Project[]>('/api/projects'),
  getProject: (id: number) => apiFetch<Project>(`/api/projects/${id}`),
  createProject: (payload: {
    title: string;
    style: string;
    description?: string;
    scene_json?: GardenScene;
  }) =>
    apiFetch<Project>('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  saveProjectScene: (id: number, scene_json: GardenScene, thumbnail_data_url?: string) =>
    apiFetch<Project>(`/api/projects/${id}/scene`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scene_json, thumbnail_data_url }),
    }),
  deleteProject: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),

  getSketchOptions: () => apiFetch<SketchOptions>('/api/sketch/options'),
  getSampleSketches: () => apiFetch<SampleSketch[]>('/api/sketch/samples'),

  processSketch: (file: File | Blob, method: string, threshold1: number, threshold2: number) => {
    const form = new FormData();
    form.append('file', file, file instanceof File ? file.name : 'sketch.png');
    form.append('method', method);
    form.append('threshold1', String(threshold1));
    form.append('threshold2', String(threshold2));
    return apiFetch<{
      filename: string;
      width: number;
      height: number;
      size_bytes: number;
      method: string;
      original_data_url: string;
      processed_data_url: string;
    }>('/api/sketch/process', { method: 'POST', body: form });
  },

  analyzeSketch: (file: File | Blob) => {
    const form = new FormData();
    form.append('file', file, file instanceof File ? file.name : 'sketch.png');
    return apiFetch<{ analysis: string }>('/api/sketch/analyze', { method: 'POST', body: form });
  },

  extract3DScene: (file: File | Blob) => {
    const form = new FormData();
    form.append('file', file, file instanceof File ? file.name : 'sketch.png');
    return apiFetch<{
      scene: {
        lotWidth?: number;
        lotDepth?: number;
        recommendedStyle?: string;
        summary?: string;
        items?: Array<Partial<SceneItem> & { type: SceneItem['type'] }>;
      };
    }>('/api/sketch/extract-3d', { method: 'POST', body: form });
  },

  buildPrompt: (payload: {
    analysis: string;
    style: string;
    custom_prompt: string;
    lighting: string;
    camera_view: string;
  }) =>
    apiFetch<{ prompt: string }>('/api/sketch/build-prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getRenderProviders: () => apiFetch<{ providers: RenderProvider[] }>('/api/render/providers'),
  getAIDiagnostics: () => apiFetch<AIDiagnostics>('/api/ai/diagnostics'),
  summarizeScenePrompt: (scene: GardenScene) =>
    apiFetch<{ prompt: string }>('/api/sketch/scene-prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scene),
    }),

  generateRender: (payload: {
    file: Blob;
    title: string;
    style: string;
    lighting: string;
    camera_view: string;
    prompt: string;
    analysis: string;
    source_type: string;
    provider: string;
    guidance: number;
    project_id?: number | null;
  }) => {
    const form = new FormData();
    form.append('file', payload.file, 'reference.png');
    form.append('title', payload.title);
    form.append('style', payload.style);
    form.append('lighting', payload.lighting);
    form.append('camera_view', payload.camera_view);
    form.append('prompt', payload.prompt);
    form.append('analysis', payload.analysis);
    form.append('source_type', payload.source_type);
    form.append('provider', payload.provider);
    form.append('guidance', String(payload.guidance));
    if (payload.project_id) {
      form.append('project_id', String(payload.project_id));
    }
    return apiFetch<GenerationItem>('/api/render/generate', { method: 'POST', body: form });
  },

  listGallery: (style = 'All') =>
    apiFetch<GenerationItem[]>(`/api/gallery?style=${encodeURIComponent(style)}`),
  deleteGalleryItem: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/gallery/${id}`, { method: 'DELETE' }),
};

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
