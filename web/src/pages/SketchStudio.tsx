import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Box,
  Download,
  Loader2,
  Sliders,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { AIDiagnostics, api, dataUrlToBlob, SampleSketch, SceneItem } from '../api/client';
import { useStudioStore } from '../store/studioStore';

const METHODS = ['Pencil Sketch', 'Edge Detection', 'Grayscale', 'Clean Line Art'];
const STYLES = [
  'Modern Minimalist',
  'Tropical Paradise',
  'Japanese Zen',
  'Mediterranean',
  'Luxury Contemporary',
  'Natural Cottage',
];
const LIGHTING = ['Natural Daylight', 'Golden Hour', 'Soft Twilight', 'Morning Mist'];

export const SketchStudio: React.FC = () => {
  const navigate = useNavigate();
  const {
    sketchDataUrl,
    processedSketchDataUrl,
    sketchFilename,
    geminiAnalysis,
    generatedPrompt,
    selectedStyle,
    selectedLighting,
    setSketchContext,
    setStyleSettings,
    setActiveScene,
    setRenderSourceMode,
  } = useStudioStore();

  const [samples, setSamples] = useState<SampleSketch[]>([]);
  const [diagnostics, setDiagnostics] = useState<AIDiagnostics | null>(null);
  const [imageFile, setImageFile] = useState<Blob | null>(null);
  const [meta, setMeta] = useState<{ width: number; height: number; sizeKb: string } | null>(
    null
  );

  const [method, setMethod] = useState('Pencil Sketch');
  const [threshold1, setThreshold1] = useState(50);
  const [threshold2, setThreshold2] = useState(150);
  const [customInstructions, setCustomInstructions] = useState('');

  const [processing, setProcessing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [extracting3D, setExtracting3D] = useState(false);
  const [buildingPrompt, setBuildingPrompt] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    api.getSampleSketches().then(setSamples).catch(() => {});
    api.getAIDiagnostics().then(setDiagnostics).catch(() => {});
  }, []);

  const loadBlobAsSketch = (blob: Blob, filename: string, styleHint?: string) => {
    setImageFile(blob);
    setError('');
    setStatusMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        setMeta({
          width: img.width,
          height: img.height,
          sizeKb: (blob.size / 1024).toFixed(1),
        });
      };
      img.src = dataUrl;
      setSketchContext({
        sketchDataUrl: dataUrl,
        processedSketchDataUrl: null,
        sketchFilename: filename,
        geminiAnalysis: '',
        generatedPrompt: '',
      });
      if (styleHint) {
        setStyleSettings({ selectedStyle: styleHint });
      }
    };
    reader.readAsDataURL(blob);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    loadBlobAsSketch(file, file.name);
  };

  const handleLoadSample = async (sample: SampleSketch) => {
    try {
      const res = await fetch(sample.url);
      const blob = await res.blob();
      loadBlobAsSketch(blob, sample.filename, sample.recommendedStyle);
      setStatusMsg(`Loaded sample: ${sample.title}`);
    } catch {
      setError('Could not load sample sketch.');
    }
  };

  const getActiveBlob = async (): Promise<Blob> => {
    if (imageFile) return imageFile;
    if (sketchDataUrl) return dataUrlToBlob(sketchDataUrl);
    throw new Error('Please upload or choose a garden sketch first.');
  };

  const handleProcessSketch = async () => {
    try {
      setError('');
      setProcessing(true);
      const blob = await getActiveBlob();
      const res = await api.processSketch(blob, method, threshold1, threshold2);
      setSketchContext({
        sketchDataUrl: res.original_data_url,
        processedSketchDataUrl: res.processed_data_url,
        sketchFilename: res.filename,
      });
      setMeta({
        width: res.width,
        height: res.height,
        sizeKb: (res.size_bytes / 1024).toFixed(1),
      });
      setStatusMsg(`Applied "${method}" OpenCV filter.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sketch processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleAnalyzeGemini = async () => {
    try {
      setError('');
      setAnalyzing(true);
      const blob = await getActiveBlob();
      const res = await api.analyzeSketch(blob);
      setSketchContext({ geminiAnalysis: res.analysis });
      setStatusMsg('Gemini 2.5 architectural analysis completed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gemini analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExtract3D = async () => {
    try {
      setError('');
      setExtracting3D(true);
      const blob = await getActiveBlob();
      const res = await api.extract3DScene(blob);
      const items: SceneItem[] = (res.scene.items || []).map((item, idx) => ({
        id: item.id || `gem-${Date.now()}-${idx}`,
        type: item.type,
        label: item.label || item.type,
        x: Number(item.x ?? 0),
        z: Number(item.z ?? 0),
        rotationY: Number(item.rotationY ?? 0),
        scale: Number(item.scale ?? 1),
      }));
      if (res.scene.recommendedStyle) {
        setStyleSettings({ selectedStyle: res.scene.recommendedStyle });
      }
      setActiveScene({
        lotWidth: Number(res.scene.lotWidth ?? 20),
        lotDepth: Number(res.scene.lotDepth ?? 20),
        sunAzimuth: 55,
        sunElevation: 48,
        groundStyle: 'lush_lawn',
        items,
      });
      navigate('/editor-3d');
    } catch (err) {
      setError(err instanceof Error ? err.message : '3D extraction failed.');
    } finally {
      setExtracting3D(false);
    }
  };

  const handleBuildPrompt = async () => {
    try {
      setError('');
      setBuildingPrompt(true);
      const res = await api.buildPrompt({
        analysis: geminiAnalysis,
        style: selectedStyle,
        custom_prompt: customInstructions,
        lighting: selectedLighting,
        camera_view: 'Preserve Reference View',
      });
      setSketchContext({ generatedPrompt: res.prompt });
      setStatusMsg('Smart landscape prompt assembled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prompt builder failed.');
    } finally {
      setBuildingPrompt(false);
    }
  };

  const handleSendToRenderer = (useProcessed: boolean) => {
    setRenderSourceMode(useProcessed && processedSketchDataUrl ? 'processed' : 'sketch');
    navigate('/ai-renderer');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <h1 className="font-display text-3xl font-bold text-forest-900">Sketch Studio</h1>
        <p className="mt-1 text-sm text-ink-700">
          Upload a hand-drawn garden sketch, refine lines with OpenCV, run Gemini 2.5
          architectural critique, or auto-generate a 3D scene.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {diagnostics && !diagnostics.services.gemini.configured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <span className="font-bold">Gemini API key missing:</span>{' '}
            <span>
              Set <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">GEMINI_API_KEY</code> in{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env</code> (see{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code>) and restart the server to enable Sketch Analysis and Sketch-to-3D extraction. OpenCV processing works offline.
            </span>
          </div>
        </div>
      )}
      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {statusMsg}
        </div>
      )}

      {/* Upload + Sample Selector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-forest-900">
            01 · Upload Garden Sketch
          </h2>
          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-forest-700/30 bg-cream-50 px-4 py-8 text-center transition hover:border-forest-700">
            <Upload className="h-8 w-8 text-forest-800" />
            <span className="mt-2 text-sm font-semibold text-forest-900">
              Click to upload PNG, JPG or JPEG
            </span>
            <span className="mt-1 text-xs text-ink-500">
              {sketchDataUrl ? `Active: ${sketchFilename}` : 'Top-down plans or perspective sketches'}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {samples.length > 0 && (
            <div className="mt-5">
              <div className="text-xs font-bold uppercase tracking-wider text-ink-500">
                Or Load Reference Sketch
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                {samples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="overflow-hidden rounded-xl border border-cream-200 bg-cream-50 text-left transition hover:border-forest-700"
                  >
                    <img
                      src={sample.url}
                      alt={sample.title}
                      className="h-20 w-full object-cover"
                    />
                    <div className="truncate p-1.5 text-[11px] font-medium text-forest-900">
                      {sample.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {meta && (
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-cream-100 p-3 text-center">
              <div>
                <div className="text-[10px] uppercase text-ink-500">Width</div>
                <div className="font-mono text-sm font-semibold text-forest-900">
                  {meta.width}px
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-ink-500">Height</div>
                <div className="font-mono text-sm font-semibold text-forest-900">
                  {meta.height}px
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-ink-500">Size</div>
                <div className="font-mono text-sm font-semibold text-forest-900">
                  {meta.sizeKb} KB
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Visual Preview + OpenCV Controls */}
        <div className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-forest-900">
              02 · OpenCV Line Conditioning
            </h2>
            {sketchDataUrl && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSendToRenderer(false)}
                  className="rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  Send Sketch to AI Renderer →
                </button>
                <button
                  type="button"
                  disabled={extracting3D}
                  onClick={handleExtract3D}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brass-500 px-3.5 py-2 text-xs font-bold text-forest-950 hover:bg-brass-400 disabled:opacity-60"
                >
                  {extracting3D ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Box className="h-3.5 w-3.5" />
                  )}
                  <span>Convert to 3D Scene</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl bg-cream-50 p-3.5">
            <div className="min-w-[180px] flex-1">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                <Sliders className="h-3.5 w-3.5" /> Filter Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1 w-full rounded-lg border border-cream-200 bg-white px-3 py-2 text-sm text-ink-900"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {method === 'Edge Detection' && (
              <>
                <div className="w-32">
                  <label className="text-xs text-ink-700">Lower: {threshold1}</label>
                  <input
                    type="range"
                    min={0}
                    max={250}
                    value={threshold1}
                    onChange={(e) => setThreshold1(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="w-32">
                  <label className="text-xs text-ink-700">Upper: {threshold2}</label>
                  <input
                    type="range"
                    min={5}
                    max={255}
                    value={threshold2}
                    onChange={(e) => setThreshold2(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </>
            )}

            <button
              type="button"
              disabled={!sketchDataUrl || processing}
              onClick={handleProcessSketch}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-800 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-700 disabled:opacity-50"
            >
              {processing && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Process Sketch</span>
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-cream-200 bg-cream-50 p-2">
              <div className="mb-1.5 px-1 text-xs font-semibold text-ink-500">Original</div>
              {sketchDataUrl ? (
                <img
                  src={sketchDataUrl}
                  alt="Original sketch"
                  className="h-64 w-full rounded-lg object-contain bg-white"
                />
              ) : (
                <div className="flex h-64 items-center justify-center text-xs text-ink-500">
                  Upload or pick a sample sketch
                </div>
              )}
            </div>

            <div className="rounded-xl border border-cream-200 bg-cream-50 p-2">
              <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-semibold text-ink-500">
                <span>Processed ({method})</span>
                {processedSketchDataUrl && (
                  <a
                    href={processedSketchDataUrl}
                    download="gardenforge_processed.png"
                    className="inline-flex items-center gap-1 text-forest-800 hover:underline"
                  >
                    <Download className="h-3 w-3" /> PNG
                  </a>
                )}
              </div>
              {processedSketchDataUrl ? (
                <div className="space-y-2">
                  <img
                    src={processedSketchDataUrl}
                    alt="Processed sketch"
                    className="h-56 w-full rounded-lg object-contain bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendToRenderer(true)}
                    className="w-full rounded-lg border border-forest-800/30 bg-white py-1.5 text-xs font-semibold text-forest-900 hover:bg-forest-900 hover:text-white"
                  >
                    Use Processed Line Art in AI Renderer
                  </button>
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center text-xs text-ink-500">
                  Click "Process Sketch" to preview OpenCV output
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Gemini Analysis + Prompt Generator (Always accessible once sketch loaded) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-forest-900">
                03 · Gemini 2.5 Architectural Analysis
              </h2>
              <p className="text-xs text-ink-500">
                Identifies zones, foliage, hardscape, water features & improvements.
              </p>
            </div>
            <button
              type="button"
              disabled={!sketchDataUrl || analyzing}
              onClick={handleAnalyzeGemini}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-brass-400" />
              )}
              <span>Analyze with Gemini</span>
            </button>
          </div>

          <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border border-cream-200 bg-cream-50 p-4 text-sm leading-relaxed text-ink-900 whitespace-pre-wrap">
            {geminiAnalysis ||
              'Run Gemini analysis to generate a 7-section landscape architecture report.'}
          </div>
        </div>

        <div className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-forest-900">
            04 · Smart Prompt Builder
          </h2>

          <div className="mt-4 space-y-3">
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
              <label className="text-xs font-semibold text-ink-700">Lighting Mood</label>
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

            <div>
              <label className="text-xs font-semibold text-ink-700">
                Additional Design Notes
              </label>
              <textarea
                rows={3}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="e.g. Add warm bollard lights, travertine pool coping, flowering jasmine..."
                className="mt-1 w-full rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="button"
              disabled={buildingPrompt}
              onClick={handleBuildPrompt}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-700"
            >
              {buildingPrompt ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4 text-brass-400" />
              )}
              <span>Assemble AI Render Prompt</span>
            </button>

            <textarea
              rows={5}
              value={generatedPrompt}
              onChange={(e) => setSketchContext({ generatedPrompt: e.target.value })}
              placeholder="Generated landscape prompt appears here and carries directly into AI Renderer..."
              className="w-full rounded-xl border border-cream-200 bg-cream-50 p-3 font-mono text-xs text-ink-900"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
