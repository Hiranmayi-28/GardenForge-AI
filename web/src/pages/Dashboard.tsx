import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Images,
  PenTool,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, DashboardStats, Project } from '../api/client';
import { DEFAULT_SCENE, useStudioStore } from '../store/studioStore';

const STYLES = [
  'Luxury Contemporary',
  'Modern Minimalist',
  'Japanese Zen',
  'Tropical Paradise',
  'Mediterranean',
  'Natural Cottage',
];

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const setActiveProject = useStudioStore((s) => s.setActiveProject);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStyle, setNewStyle] = useState(STYLES[0]);
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleOpenIn3D = (project: Project) => {
    setActiveProject(project.id, project.title, project.scene_json);
    navigate('/editor-3d');
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      setCreating(true);
      const created = await api.createProject({
        title: newTitle.trim(),
        style: newStyle,
        description: newDesc.trim() || 'Custom interactive 3D landscape project',
        scene_json: DEFAULT_SCENE,
      });
      setActiveProject(created.id, created.title, created.scene_json);
      setShowCreate(false);
      setNewTitle('');
      setNewDesc('');
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    try {
      await api.deleteProject(id);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest-900 sm:text-4xl">
            Landscape Studio Dashboard
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Manage 3D garden layouts, analyze sketches with Gemini, and render HD concepts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800"
        >
          <Plus className="h-4 w-4 text-brass-400" />
          <span>New 3D Project</span>
        </button>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-950 via-forest-900 to-forest-700 p-7 text-white shadow-lg sm:p-9">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brass-400">
            Unified 3D & Generative Pipeline
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
            Design your dream landscape in 3D, then render it photorealistically.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-cream-200/85">
            Start from a hand-drawn sketch or sculpt directly in the Three.js editor.
            Every snapshot and render stays synced inside your workspace gallery.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/editor-3d')}
              className="inline-flex items-center gap-2 rounded-xl bg-brass-500 px-4 py-2.5 text-sm font-bold text-forest-950 transition hover:bg-brass-400"
            >
              <Box className="h-4 w-4" />
              <span>Open 3D Garden Editor</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/sketch-studio')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <PenTool className="h-4 w-4" />
              <span>Analyze a Sketch</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Create Project Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateProject}
          className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm"
        >
          <h3 className="font-display text-xl font-bold text-forest-900">
            Create New Landscape Project
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">
                Project Name
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Villa Courtyard Retreat"
                className="mt-1.5 w-full rounded-xl border border-cream-200 bg-cream-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-forest-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">
                Landscape Style
              </label>
              <select
                value={newStyle}
                onChange={(e) => setNewStyle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-cream-200 bg-cream-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-forest-700 focus:outline-none"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">
              Brief / Notes
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Optional site notes, dimensions, or client goals"
              className="mt-1.5 w-full rounded-xl border border-cream-200 bg-cream-50 px-3.5 py-2.5 text-sm text-ink-900 focus:border-forest-700 focus:outline-none"
            />
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-cream-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-cream-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-forest-900 px-5 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      )}

      {/* Live Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Projects',
            value: loading ? '—' : stats?.total_projects ?? 0,
            badge: 'Saved in SQLite',
          },
          {
            label: 'AI Renders',
            value: loading ? '—' : stats?.total_renders ?? 0,
            badge: '1024 × 1024 HD',
          },
          {
            label: 'Interactive 3D Scenes',
            value: loading ? '—' : stats?.saved_scenes ?? 0,
            badge: 'Three.js Ready',
          },
          {
            label: 'Design Styles',
            value: loading ? '—' : stats?.available_styles ?? 6,
            badge: stats?.cloudflare_ready ? 'Cloudflare Connected' : 'Check API Keys',
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              {metric.label}
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-forest-900">
              {metric.value}
            </div>
            <span className="mt-3 inline-block rounded-full bg-forest-900/10 px-2.5 py-0.5 text-xs font-semibold text-forest-800">
              {metric.badge}
            </span>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-display text-2xl font-bold text-forest-900">Quick Actions</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          {[
            {
              title: '3D Garden Editor',
              desc: 'Build interactive 3D terrain, pools, pergolas & plantings.',
              icon: Box,
              to: '/editor-3d',
            },
            {
              title: 'Sketch Studio',
              desc: 'Process sketches with OpenCV & analyze via Gemini 2.5.',
              icon: PenTool,
              to: '/sketch-studio',
            },
            {
              title: 'AI Renderer',
              desc: 'Generate FLUX.2 Klein 9B renders from sketches or 3D.',
              icon: Sparkles,
              to: '/ai-renderer',
            },
            {
              title: 'Design Gallery',
              desc: 'Compare source layouts against photorealistic concepts.',
              icon: Images,
              to: '/gallery',
            },
          ].map(({ title, desc, icon: Icon, to }) => (
            <button
              key={to}
              type="button"
              onClick={() => navigate(to)}
              className="group flex flex-col justify-between rounded-2xl border border-cream-200 bg-white p-5 text-left shadow-sm transition hover:border-forest-700/40 hover:shadow-md"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-900/10 text-forest-800 transition group-hover:bg-forest-900 group-hover:text-brass-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-forest-900">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-700">{desc}</p>
              </div>
              <div className="mt-4 text-xs font-semibold text-forest-800">Open →</div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Projects */}
      <div>
        <h2 className="font-display text-2xl font-bold text-forest-900">
          Projects & 3D Templates
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {(stats?.recent_projects || []).map((project) => (
            <div
              key={project.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm"
            >
              <div className="relative h-44 bg-cream-200">
                {project.thumbnail_url ? (
                  <img
                    src={project.thumbnail_url}
                    alt={project.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-ink-500">
                    3D Scene Ready
                  </div>
                )}
                <span className="absolute right-3 top-3 rounded-full bg-forest-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  {project.status}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="text-xs font-semibold text-brass-600">{project.style}</div>
                  <h3 className="mt-1 font-display text-lg font-bold text-forest-900">
                    {project.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-700">
                    {project.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-cream-200 pt-3">
                  <button
                    type="button"
                    onClick={() => handleOpenIn3D(project)}
                    className="rounded-lg bg-forest-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800"
                  >
                    Open in 3D Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(project.id)}
                    title="Delete project"
                    className="rounded-lg p-1.5 text-ink-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
