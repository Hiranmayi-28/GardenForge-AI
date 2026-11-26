import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  AIDiagnostics,
  api,
  dataUrlToBlob,
  Project,
  RenderProvider,
  SampleSketch,
} from '../api/client';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { useStudioStore } from '../store/studioStore';

const STYLES = [
  'Modern Minimalist',
  'Tropical Paradise',
  'Japanese Zen',
  'Mediterranean',
  'Luxury Contemporary',
  'Natural Cottage',
];
const LIGHTING = ['Natural Daylight', 'Golden Hour', 'Soft Twilight', 'Morning Mist'];
const CAMERAS = [
  'Preserve Reference View',
  'Eye-Level Perspective',
  'Top-Down Site Plan',
  'Isometric Courtyard',
];

export const AIRenderer: React.FC = () => {
  const {
    activeProjectId,
    sketchDataUrl,
    processedSketchDataUrl,
    snapshot3DDataUrl,
    renderSourceMode,
    geminiAnalysis,
    generatedPrompt,
    promptRevision,
    selectedStyle,
    selectedLighting,
    selectedCameraView,
    activeScene,
    latestRender,
    setRenderSourceMode,
    setStyleSettings,
    setLatestRender,
  } = useStudioStore();

  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<Blob | null>(null);
  const [samples, setSamples] = useState<SampleSketch[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [providers, setProviders] = useState<RenderProvider[]>([]);
  const [diagnostics, setDiagnostics] = useState<AIDiagnostics | null>(null);

  const [title, setTitle] = useState('GardenForge HD Concept');
  const [prompt, setPrompt] = useState(generatedPrompt || '');
  const [provider, setProvider] = useState('cloudflare');
  const [guidance, setGuidance] = useState(4.5);
  const [projectId, setProjectId] = useState<number | ''>(activeProjectId || '');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setPrompt(generatedPrompt || '');
  }, [generatedPrompt, promptRevision]);

  useEffect(() => {
    api.getSampleSketches().then(setSamples).catch(() => {});
    api.listProjects().then(setProjects).catch(() => {});
    api.getAIDiagnostics().then(setDiagnostics).catch(() => {});
    api
      .getRenderProviders()
      .then((res) => setProviders(res.providers))
      .catch(() => {});
  }, []);

  const activeReferenceUrl =
    uploadUrl ||
    (renderSourceMode === '3d_snapshot' && snapshot3DDataUrl) ||
    (renderSourceMode === 'processed' && processedSketchDataUrl) ||
    sketchDataUrl ||
    snapshot3DDataUrl;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    const reader = new FileReader();
    reader.onload = () => setUploadUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handlePickSample = async (sample: SampleSketch) => {
    const res = await fetch(sample.url);
    const blob = await res.blob();
    setUploadFile(blob);
    setUploadUrl(sample.url);
    setTitle(`${sample.title} Render`);
    setStyleSettings({ selectedStyle: sample.recommendedStyle });
  };

  const handleGenerate = async () => {
    try {
      setError('');
      if (!activeReferenceUrl && !uploadFile) {
        throw new Error('Select a sketch, 3D snapshot, or upload an image first.');
      }
      setGenerating(true);
      const blob = uploadFile || (await dataUrlToBlob(activeReferenceUrl!));
      const sourceType =
        !uploadFile && renderSourceMode === '3d_snapshot' ? '3d_snapshot' : 'sketch';

      const result = await api.generateRender({
        file: blob,
        title,
        style: selectedStyle,
        lighting: selectedLighting,
        camera_view: selectedCameraView,
        prompt,
        analysis: geminiAnalysis,
        source_type: sourceType,
        provider,
        guidance,
        project_id: projectId ? Number(projectId) : null,
      });
      setLatestRender(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI render failed.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <h1 className="font-display text-3xl font-bold text-forest-900">
          AI Landscape Renderer
        </h1>
        <p className="mt-1 text-sm text-ink-700">
          Powered by Cloudflare Workers AI (FLUX.2 Klein 9B). Transform any Sketch Studio
          layout or Three.js 3D snapshot into a 1024×1024 photorealistic design.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {diagnostics &&
        provider === 'cloudflare' &&
        !diagnostics.services.cloudflare.configured && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <span className="font-bold">Cloudflare Workers AI credentials missing:</span>{' '}
              <span>
                Missing{' '}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  {diagnostics.services.cloudflare.missing_vars.join(', ')}
                </code>
                . Add them to <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env</code>{' '}
                (see <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code>) and restart the server to run FLUX.2 Klein 9B rendering.
              </span>
            </div>
          </div>
        )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Source & Controls */}
        <div className="space-y-5 rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-bold text-forest-900">
              1 · Reference Source
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {snapshot3DDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadUrl(null);
                    setUploadFile(null);
                    setRenderSourceMode('3d_snapshot');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    !uploadUrl && renderSourceMode === '3d_snapshot'
                      ? 'bg-forest-900 text-white'
                      : 'bg-cream-100 text-ink-700'
                  }`}
                >
                  3D Editor Snapshot
                </button>
              )}
              {sketchDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadUrl(null);
                    setUploadFile(null);
                    setRenderSourceMode('sketch');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    !uploadUrl && renderSourceMode === 'sketch'
                      ? 'bg-forest-900 text-white'
                      : 'bg-cream-100 text-ink-700'
                  }`}
                >
                  Studio Sketch
                </button>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cream-200 bg-cream-50 px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-cream-200">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Image</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {activeReferenceUrl ? (
              <img
                src={activeReferenceUrl}
                alt="Reference input"
                className="mt-3 h-52 w-full rounded-xl border border-cream-200 bg-cream-50 object-contain"
              />
            ) : (
              <div className="mt-3 flex h-40 items-center justify-center rounded-xl border border-dashed border-cream-200 bg-cream-50 text-xs text-ink-500">
                Upload an image, capture from 3D Editor, or pick a sample below
              </div>
            )}

            {samples.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handlePickSample(s)}
                    className="overflow-hidden rounded-lg border border-cream-200 text-left hover:border-forest-700"
                  >
                    <img src={s.url} alt={s.title} className="h-14 w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-cream-200 pt-4">
            <h2 className="font-display text-lg font-bold text-forest-900">
              2 · Style & Generation Settings
            </h2>

            <div>
              <label className="text-xs font-semibold text-ink-700">Render Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-ink-700">Landscape Style</label>
                <select
                  value={selectedStyle}
                  onChange={(e) => setStyleSettings({ selectedStyle: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
                >
                  {STYLES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-700">Lighting</label>
                <select
                  value={selectedLighting}
                  onChange={(e) => setStyleSettings({ selectedLighting: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
                >
                  {LIGHTING.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-ink-700">Camera Framing</label>
                <select
                  value={selectedCameraView}
                  onChange={(e) =>
                    setStyleSettings({ selectedCameraView: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
                >
                  {CAMERAS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-700">Attach to Project</label>
                <select
                  value={projectId}
                  onChange={(e) =>
                    setProjectId(e.target.value ? Number(e.target.value) : '')
                  }
                  className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
                >
                  <option value="">Standalone Gallery Render</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-ink-700">
                AI Model Provider
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
              >
                {providers.length > 0 ? (
                  providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.configured ? '✓' : '(Key Missing)'}
                    </option>
                  ))
                ) : (
                  <option value="cloudflare">Cloudflare Workers AI · FLUX.2 Klein 9B</option>
                )}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-ink-700">
                <span>Guidance Strength</span>
                <span className="font-mono">{guidance.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={8.0}
                step={0.5}
                value={guidance}
                onChange={(e) => setGuidance(Number(e.target.value))}
                className="mt-1 w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-ink-700">
                  Landscape Prompt
                </label>
                {activeScene.items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      api
                        .summarizeScenePrompt(activeScene)
                        .then((r) => setPrompt(r.prompt))
                        .catch(() => {});
                    }}
                    className="text-[11px] font-semibold text-forest-800 hover:underline"
                  >
                    Sync from 3D Scene
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe materials, plants, lighting, pool water, seating, and mood..."
                className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 p-3 text-sm"
              />
            </div>

            <button
              type="button"
              disabled={generating || !activeReferenceUrl}
              onClick={handleGenerate}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-forest-800 disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-brass-400" />
                  <span>Rendering 1024 × 1024 Landscape...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-brass-400" />
                  <span>Generate 1024 × 1024 Landscape</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Output Showcase */}
        <div className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-forest-900">
              3 · Visualization Output
            </h2>
            {latestRender && (
              <a
                href={latestRender.rendered_image_url}
                download={`${latestRender.title.replace(/\s+/g, '_')}.png`}
                className="inline-flex items-center gap-2 rounded-xl bg-brass-500 px-4 py-2 text-xs font-bold text-forest-950 hover:bg-brass-400"
              >
                <Download className="h-4 w-4" />
                <span>Download HD PNG</span>
              </a>
            )}
          </div>

          {latestRender ? (
            <div className="mt-5 space-y-5">
              <BeforeAfterSlider
                beforeUrl={latestRender.source_image_url}
                afterUrl={latestRender.rendered_image_url}
                beforeLabel="Reference Layout"
                afterLabel={`${latestRender.width} × ${latestRender.height} AI`}
                className="aspect-square max-h-[560px] w-full"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-50 px-4 py-3 text-xs text-ink-700">
                <span>
                  <b>Style:</b> {latestRender.style} · <b>Lighting:</b> {latestRender.lighting}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                  Saved to Gallery
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex h-[500px] flex-col items-center justify-center rounded-2xl border border-dashed border-cream-200 bg-cream-50 p-8 text-center">
              <Sparkles className="h-10 w-10 text-brass-500" />
              <div className="mt-3 font-display text-xl font-bold text-forest-900">
                Ready for Photorealistic Rendering
              </div>
              <p className="mt-2 max-w-md text-sm text-ink-700">
                Your generated 1024×1024 render will appear here with an interactive
                before/after comparison slider and automatic archiving in the Gallery.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
