import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, OrbitControls, TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Camera,
  Copy,
  Eye,
  FolderOpen,
  Grid as GridIcon,
  Layers,
  Loader2,
  Maximize2,
  Move,
  Plus,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react';
import { api, GardenScene, Project, SceneItem } from '../api/client';
import { createUniqueItemId, useStudioStore } from '../store/studioStore';
import {
  clampToLot,
  findNonOverlappingPosition,
  GARDEN_CATALOG,
  GROUND_COLORS,
} from '../components/three/GardenCatalog';
import { AssetThumbnail } from '../components/three/AssetThumbnail';
import { Environment3D, RenderQuality } from '../components/three/Environment3D';
import { ProceduralGardenAsset } from '../components/three/ProceduralGardenAssets';

type TransformMode = 'translate' | 'rotate' | 'scale';
type CameraPreset = 'iso' | 'eye' | 'aerial' | 'garden' | 'poolside' | 'front' | 'top';

const CAMERA_PRESETS: Array<{
  id: CameraPreset;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
  aiFraming: string;
}> = [
  { id: 'iso', label: '3/4 Property', pos: [16, 11, 17], target: [0, 1.0, 0], aiFraming: 'Isometric Courtyard' },
  { id: 'eye', label: 'Eye-Level', pos: [0, 1.85, 13.8], target: [0, 1.5, -3], aiFraming: 'Eye-Level Perspective' },
  { id: 'aerial', label: 'Aerial', pos: [22, 20, 22], target: [0, 0.5, 1], aiFraming: 'Isometric Courtyard' },
  { id: 'garden', label: 'Garden', pos: [-6.5, 1.8, 8.2], target: [1.5, 1.2, -3.5], aiFraming: 'Eye-Level Perspective' },
  { id: 'poolside', label: 'Poolside', pos: [2.4, 1.55, 7.2], target: [4.8, 0.7, -2.5], aiFraming: 'Eye-Level Perspective' },
  { id: 'front', label: 'Front Elevation', pos: [0, 3.2, 25], target: [0, 1.8, -2], aiFraming: 'Eye-Level Perspective' },
  { id: 'top', label: 'Top Plan', pos: [0, 30, 0.01], target: [0, 0, 0], aiFraming: 'Top-Down Site Plan' },
];

const CameraRig: React.FC<{
  preset: CameraPreset;
  presetTick: number;
  orbitRef: React.RefObject<any>;
}> = ({ preset, presetTick, orbitRef }) => {
  const { camera } = useThree();

  useEffect(() => {
    const cfg = CAMERA_PRESETS.find((c) => c.id === preset) || CAMERA_PRESETS[0];
    camera.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    orbitRef.current?.target.set(cfg.target[0], cfg.target[1], cfg.target[2]);
    orbitRef.current?.update();
  }, [preset, presetTick, camera, orbitRef]);

  return null;
};

const SceneItemNode: React.FC<{
  item: SceneItem;
  isSelected: boolean;
  nightGlow: boolean;
  isDraggingGizmo: boolean;
  onSelect: (id: string) => void;
  registerRef: (id: string, group: THREE.Group | null) => void;
}> = ({ item, isSelected, nightGlow, isDraggingGizmo, onSelect, registerRef }) => {
  const groupRef = useRef<THREE.Group | null>(null);

  useLayoutEffect(() => {
    registerRef(item.id, groupRef.current);
    return () => registerRef(item.id, null);
  }, [item.id, registerRef]);

  // Keep Three.js Group transforms synchronized with React/Zustand scene state
  useLayoutEffect(() => {
    const g = groupRef.current;
    if (!g || (isSelected && isDraggingGizmo)) return;
    g.position.set(item.x, 0, item.z);
    g.rotation.set(0, item.rotationY, 0);
    g.scale.setScalar(item.scale);
  }, [item.x, item.z, item.rotationY, item.scale, isSelected, isDraggingGizmo]);

  return (
    <group
      ref={groupRef}
      position={[item.x, 0, item.z]}
      rotation={[0, item.rotationY, 0]}
      scale={[item.scale, item.scale, item.scale]}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        onSelect(item.id);
      }}
    >
      <ProceduralGardenAsset item={item} isSelected={isSelected} nightGlow={nightGlow} />
    </group>
  );
};

const SceneContent: React.FC<{
  scene: GardenScene;
  quality: RenderQuality;
  selectedId: string | null;
  transformMode: TransformMode;
  snapGrid: boolean;
  showGrid: boolean;
  onSelect: (id: string | null) => void;
  onItemChange: (updated: SceneItem) => void;
  preset: CameraPreset;
  presetTick: number;
}> = ({
  scene,
  quality,
  selectedId,
  transformMode,
  snapGrid,
  showGrid,
  onSelect,
  onItemChange,
  preset,
  presetTick,
}) => {
  const orbitRef = useRef<any>(null);
  const itemRefs = useRef<Record<string, THREE.Group | null>>({});
  const suppressDeselectUntilRef = useRef(0);
  const [draggingGizmo, setDraggingGizmo] = useState(false);
  const [selectedObject, setSelectedObject] = useState<THREE.Group | null>(null);

  const registerRef = React.useCallback((id: string, group: THREE.Group | null) => {
    if (group) {
      itemRefs.current[id] = group;
    } else {
      delete itemRefs.current[id];
    }
  }, []);

  // Re-resolve attached Three.js Group after React commits any add/delete/select change
  useLayoutEffect(() => {
    setSelectedObject(selectedId ? itemRefs.current[selectedId] ?? null : null);
  }, [selectedId, scene.items]);

  const isTwilight = scene.sunElevation < 15;
  const selectedItem = scene.items.find((i) => i.id === selectedId) || null;

  const handleSafeDeselect = () => {
    if (performance.now() < suppressDeselectUntilRef.current) return;
    onSelect(null);
  };

  const constrainGizmoObject = () => {
    if (!selectedObject || !selectedItem) return;
    selectedObject.position.y = 0;
    selectedObject.rotation.x = 0;
    selectedObject.rotation.z = 0;

    if (transformMode === 'scale') {
      const uniform = Math.max(
        0.4,
        Math.min(
          2.5,
          Math.abs(selectedObject.scale.x - selectedItem.scale) > 0.001
            ? selectedObject.scale.x
            : Math.abs(selectedObject.scale.y - selectedItem.scale) > 0.001
            ? selectedObject.scale.y
            : selectedObject.scale.z
        )
      );
      selectedObject.scale.setScalar(uniform);
    }

    const clamped = clampToLot(
      scene,
      selectedItem.type,
      selectedObject.scale.x,
      selectedObject.position.x,
      selectedObject.position.z
    );
    selectedObject.position.x = clamped.x;
    selectedObject.position.z = clamped.z;
  };

  return (
    <>
      <Environment3D scene={scene} quality={quality} onDeselect={handleSafeDeselect} />

      <CameraRig preset={preset} presetTick={presetTick} orbitRef={orbitRef} />
      <OrbitControls
        ref={orbitRef}
        enabled={!draggingGizmo}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        maxPolarAngle={Math.PI / 2 - 0.03}
        minDistance={4}
        maxDistance={58}
      />

      {showGrid && (
        <Grid
          position={[0, 0.018, 0]}
          args={[scene.lotWidth, scene.lotDepth]}
          cellSize={1}
          cellThickness={0.35}
          cellColor="#e8efe4"
          sectionSize={5}
          sectionThickness={0.75}
          sectionColor="#C7A76C"
          fadeDistance={40}
          fadeStrength={1}
        />
      )}

      {/* Render All Garden Objects */}
      {scene.items.map((item) => (
        <SceneItemNode
          key={item.id}
          item={item}
          isSelected={selectedId === item.id}
          nightGlow={isTwilight}
          isDraggingGizmo={draggingGizmo}
          onSelect={(id) => onSelect(id)}
          registerRef={registerRef}
        />
      ))}

      {/* Transform Gizmo */}
      {selectedObject && selectedItem && (
        <TransformControls
          object={selectedObject}
          mode={transformMode}
          translationSnap={snapGrid ? 0.5 : null}
          rotationSnap={snapGrid ? Math.PI / 12 : null}
          scaleSnap={snapGrid ? 0.05 : null}
          showX={transformMode !== 'rotate'}
          showY={transformMode !== 'translate'}
          showZ={transformMode !== 'rotate'}
          onMouseDown={() => setDraggingGizmo(true)}
          onObjectChange={constrainGizmoObject}
          onMouseUp={() => {
            suppressDeselectUntilRef.current = performance.now() + 240;
            setDraggingGizmo(false);
            if (!selectedObject) return;
            constrainGizmoObject();
            onItemChange({
              ...selectedItem,
              x: Number(selectedObject.position.x.toFixed(2)),
              z: Number(selectedObject.position.z.toFixed(2)),
              rotationY: Number(selectedObject.rotation.y.toFixed(3)),
              scale: Number(Math.max(0.4, Math.min(2.5, selectedObject.scale.x)).toFixed(2)),
            });
          }}
        />
      )}
    </>
  );
};

export const GardenEditor3D: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeProjectId,
    activeProjectTitle,
    activeScene,
    selectedStyle,
    setActiveProject,
    setActiveScene,
    setStyleSettings,
    setSnapshot3D,
  } = useStudioStore();

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<TransformMode>('translate');
  const [snapGrid, setSnapGrid] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [quality, setQuality] = useState<RenderQuality>('ultra');
  const [preset, setPreset] = useState<CameraPreset>('iso');
  const [presetTick, setPresetTick] = useState(0);
  const [activeCategory, setActiveCategory] = useState<
    'All' | 'Botanical' | 'Water' | 'Structures' | 'Hardscape'
  >('All');
  const [outlinerQuery, setOutlinerQuery] = useState('');

  const [history, setHistory] = useState<GardenScene[]>([]);
  const [saving, setSaving] = useState(false);
  const savingLockRef = useRef(false);
  const [toast, setToast] = useState('');

  const canvasDomRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    api.listProjects().then(setProjects).catch(() => {});
    if (activeProjectId) {
      api
        .getProject(activeProjectId)
        .then((proj) => {
          setActiveProject(proj.id, proj.title, proj.scene_json);
        })
        .catch(() => {
          // Clear stale project ID (e.g. from another DB instance) so Save creates cleanly
          setActiveProject(null, 'Untitled Garden Concept');
        });
    }
  }, []);

  const pushScene = (next: GardenScene) => {
    setHistory((h) => [...h.slice(-15), activeScene]);
    setActiveScene(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setActiveScene(prev);
    if (selectedId && !prev.items.some((i) => i.id === selectedId)) {
      setSelectedId(null);
    }
  };

  const handleAddItem = (type: SceneItem['type'], label: string, defaultScale: number) => {
    const pos = findNonOverlappingPosition(activeScene, type, defaultScale, 0, 0, snapGrid);
    const newItem: SceneItem = {
      id: createUniqueItemId(type),
      type,
      label,
      x: pos.x,
      z: pos.z,
      rotationY: 0,
      scale: defaultScale,
    };
    pushScene({ ...activeScene, items: [...activeScene.items, newItem] });
    setSelectedId(newItem.id);
    setToast(`Placed ${label} at (${pos.x}m, ${pos.z}m)`);
  };

  const handleUpdateItem = (updated: SceneItem) => {
    const clamped = clampToLot(
      activeScene,
      updated.type,
      updated.scale,
      updated.x,
      updated.z
    );
    const normalized: SceneItem = {
      ...updated,
      x: clamped.x,
      z: clamped.z,
      scale: Number(Math.max(0.4, Math.min(2.5, updated.scale)).toFixed(2)),
    };
    pushScene({
      ...activeScene,
      items: activeScene.items.map((it) => (it.id === normalized.id ? normalized : it)),
    });
  };

  const handleDuplicateItem = (targetId: string | null) => {
    const target = activeScene.items.find((i) => i.id === targetId);
    if (!target) return;
    const pos = findNonOverlappingPosition(
      activeScene,
      target.type,
      target.scale,
      target.x + 1.5,
      target.z + 1.5,
      snapGrid
    );
    const copy: SceneItem = {
      ...target,
      id: createUniqueItemId(target.type),
      label: `${target.label} Copy`,
      x: pos.x,
      z: pos.z,
    };
    pushScene({ ...activeScene, items: [...activeScene.items, copy] });
    setSelectedId(copy.id);
  };

  const handleDeleteItem = (targetId: string | null) => {
    if (!targetId) return;
    pushScene({
      ...activeScene,
      items: activeScene.items.filter((i) => i.id !== targetId),
    });
    if (selectedId === targetId) setSelectedId(null);
  };

  const captureCanvasDataUrl = (): string | undefined => {
    return canvasDomRef.current?.toDataURL('image/png');
  };

  const handleSaveProject = async () => {
    if (savingLockRef.current) return;
    savingLockRef.current = true;
    try {
      setSaving(true);
      const thumb = captureCanvasDataUrl();
      if (activeProjectId) {
        try {
          const saved = await api.saveProjectScene(activeProjectId, activeScene, thumb);
          setActiveProject(saved.id, saved.title, saved.scene_json);
          setToast(`Saved "${saved.title}" 3D scene.`);
        } catch (err) {
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          if (!msg.includes('not found')) throw err;
          const created = await api.createProject({
            title: activeProjectTitle || 'Custom 3D Garden',
            style: 'Luxury Contemporary',
            scene_json: activeScene,
          });
          const saved = await api.saveProjectScene(created.id, activeScene, thumb);
          setActiveProject(saved.id, saved.title, saved.scene_json);
          setToast(`Created & saved project "${saved.title}".`);
        }
      } else {
        const created = await api.createProject({
          title: activeProjectTitle || 'Custom 3D Garden',
          style: 'Luxury Contemporary',
          scene_json: activeScene,
        });
        const saved = await api.saveProjectScene(created.id, activeScene, thumb);
        setActiveProject(saved.id, saved.title, saved.scene_json);
        setToast(`Created & saved project "${saved.title}".`);
      }
      api.listProjects().then(setProjects).catch(() => {});
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const handleCaptureToAI = () => {
    setSelectedId(null);
    const prevGrid = showGrid;
    setShowGrid(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const dataUrl = captureCanvasDataUrl();
        setShowGrid(prevGrid);
        if (!dataUrl) return;
        const summaryNames = Array.from(
          new Set(activeScene.items.map((i) => i.label))
        ).slice(0, 12);
        const camCfg = CAMERA_PRESETS.find((c) => c.id === preset) || CAMERA_PRESETS[0];
        const groundLabel = GROUND_COLORS[activeScene.groundStyle]?.label || 'Lush Lawn Turf';
        const tod =
          activeScene.sunElevation < 15
            ? 'Soft Twilight'
            : activeScene.sunElevation < 32
            ? 'Golden Hour'
            : 'Natural Daylight';
        setStyleSettings({
          selectedLighting: tod,
          selectedCameraView: camCfg.aiFraming,
        });
        const scenePrompt = `Photorealistic ${selectedStyle} residential architectural visualization (${camCfg.label} view) featuring ${summaryNames.join(', ')} on ${groundLabel}, natural timber, travertine stone, reflective pool water, and mature layered foliage under ${tod.toLowerCase()}.`;
        setSnapshot3D(dataUrl, scenePrompt);
        navigate('/ai-renderer');
      });
    });
  };

  const selectedItem = activeScene.items.find((i) => i.id === selectedId) || null;
  const catalogFiltered = GARDEN_CATALOG.filter(
    (c) => activeCategory === 'All' || c.category === activeCategory
  );
  const outlinerItems = activeScene.items.filter((item) =>
    !outlinerQuery.trim()
      ? true
      : item.label.toLowerCase().includes(outlinerQuery.toLowerCase()) ||
        item.type.toLowerCase().includes(outlinerQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100vh-4rem)] lg:min-h-[700px]">
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-cream-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-forest-900">
            <FolderOpen className="h-4 w-4 text-brass-600" />
            <select
              aria-label="Active project"
              value={activeProjectId ?? ''}
              onChange={(e) => {
                const proj = projects.find((p) => p.id === Number(e.target.value));
                if (proj) {
                  setSelectedId(null);
                  setHistory([]);
                  setActiveProject(proj.id, proj.title, proj.scene_json);
                }
              }}
              className="rounded-lg border border-cream-200 bg-cream-50 px-2.5 py-1.5 text-xs font-semibold text-forest-900 transition hover:border-forest-700/40 focus:outline-none"
            >
              <option value="">Active Studio Scene ({activeProjectTitle})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="h-5 w-px bg-cream-200" />

          {/* Gizmo Tools */}
          <div className="flex items-center gap-1 rounded-xl bg-cream-100 p-1">
            {[
              { id: 'translate' as const, icon: Move, label: 'Move' },
              { id: 'rotate' as const, icon: RotateCw, label: 'Rotate' },
              { id: 'scale' as const, icon: Maximize2, label: 'Scale' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTransformMode(id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  transformMode === id
                    ? 'bg-forest-900 text-white shadow-sm'
                    : 'text-ink-700 hover:bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSnapGrid(!snapGrid)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              snapGrid
                ? 'border-forest-800 bg-forest-900/10 text-forest-900'
                : 'border-cream-200 text-ink-500 hover:bg-cream-50'
            }`}
          >
            Snap: {snapGrid ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setShowGrid(!showGrid)}
            title="Toggle drafting grid"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showGrid
                ? 'border-forest-800 bg-forest-900/10 text-forest-900'
                : 'border-cream-200 text-ink-500 hover:bg-cream-50'
            }`}
          >
            <GridIcon className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Grid</span>
          </button>

          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-lg border border-cream-200 px-2.5 py-1.5 text-xs font-semibold text-ink-700 transition hover:bg-cream-100 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>

          {/* Camera Presets */}
          <div className="flex items-center gap-1.5 rounded-xl bg-cream-100 px-2 py-1">
            <Eye className="h-3.5 w-3.5 text-forest-800" />
            <select
              aria-label="Camera preset"
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value as CameraPreset);
                setPresetTick((t) => t + 1);
              }}
              className="bg-transparent text-xs font-semibold text-forest-900 focus:outline-none"
            >
              {CAMERA_PRESETS.map((cam) => (
                <option key={cam.id} value={cam.id}>
                  View: {cam.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setQuality(quality === 'ultra' ? 'balanced' : 'ultra')}
            title="Toggle rendering quality vs performance"
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              quality === 'ultra'
                ? 'border-brass-500/60 bg-brass-500/15 text-forest-900'
                : 'border-cream-200 text-ink-500 hover:bg-cream-50'
            }`}
          >
            Quality: {quality === 'ultra' ? 'Ultra' : 'Balanced'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {toast && (
            <span className="hidden rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900 sm:inline-block">
              {toast}
            </span>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveProject}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cream-200 bg-white px-3.5 py-2 text-xs font-semibold text-forest-900 transition hover:border-forest-700/40 hover:bg-cream-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Save 3D Scene</span>
          </button>
          <button
            type="button"
            onClick={handleCaptureToAI}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-forest-800"
          >
            <Camera className="h-3.5 w-3.5 text-brass-400" />
            <span>Snapshot → AI Render</span>
            <Sparkles className="h-3.5 w-3.5 text-brass-400" />
          </button>
        </div>
      </div>

      {/* Main 3-Column Editor Workspace */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        {/* Left Palette: Landscape Elements with Custom Vector Thumbnails */}
        <div className="flex h-[340px] min-h-0 flex-col rounded-2xl border border-cream-200 bg-white p-3.5 shadow-sm lg:col-span-3 lg:h-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-base font-bold text-forest-900">
              <Layers className="h-4 w-4 text-brass-600" />
              <span>Landscape Library</span>
            </div>
            <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-ink-500">
              {catalogFiltered.length} assets
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1">
            {(['All', 'Botanical', 'Water', 'Structures', 'Hardscape'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  activeCategory === cat
                    ? 'bg-forest-900 text-white shadow-sm'
                    : 'bg-cream-100 text-ink-700 hover:bg-cream-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {catalogFiltered.map((entry) => (
              <button
                key={entry.type}
                type="button"
                onClick={() => handleAddItem(entry.type, entry.label, entry.defaultScale)}
                className="group flex w-full items-center gap-2.5 rounded-xl border border-cream-200 bg-cream-50/80 p-2.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-forest-700/50 hover:bg-white hover:shadow-sm"
              >
                <AssetThumbnail type={entry.type} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-forest-900">
                    {entry.label}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="rounded bg-forest-900/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-forest-800">
                      {entry.category}
                    </span>
                    <span className="truncate text-[10px] text-ink-500">
                      {entry.summary}
                    </span>
                  </div>
                </div>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-forest-800 shadow-sm ring-1 ring-cream-200 transition group-hover:bg-forest-900 group-hover:text-white">
                  <Plus className="h-3.5 w-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Center: Live Three.js WebGL Canvas */}
        <div className="relative h-[440px] overflow-hidden rounded-2xl border border-cream-200 bg-forest-950 shadow-inner lg:col-span-6 lg:h-auto lg:min-h-[460px]">
          <Canvas
            shadows="soft"
            dpr={[1, quality === 'ultra' ? 2 : 1.25]}
            gl={{
              preserveDrawingBuffer: true,
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
            camera={{ position: [16, 11, 17], fov: 38, near: 0.2, far: 320 }}
            onCreated={({ gl }) => {
              canvasDomRef.current = gl.domElement;
            }}
          >
            <SceneContent
              scene={activeScene}
              quality={quality}
              selectedId={selectedId}
              transformMode={transformMode}
              snapGrid={snapGrid}
              showGrid={showGrid}
              onSelect={setSelectedId}
              onItemChange={handleUpdateItem}
              preset={preset}
              presetTick={presetTick}
            />
          </Canvas>

          {/* Floating Quick Camera Pills */}
          <div className="absolute right-3 top-3 flex flex-wrap items-center gap-1 rounded-xl bg-forest-950/75 p-1 backdrop-blur">
            {(
              [
                { id: 'iso', label: '3/4' },
                { id: 'eye', label: 'Eye' },
                { id: 'poolside', label: 'Pool' },
                { id: 'aerial', label: 'Aerial' },
                { id: 'top', label: 'Plan' },
              ] as const
            ).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => {
                  setPreset(cam.id);
                  setPresetTick((t) => t + 1);
                }}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  preset === cam.id ? 'bg-brass-500 text-forest-950' : 'text-cream-100'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-forest-950/75 px-3 py-1.5 text-[11px] text-cream-100 backdrop-blur">
            Click asset to select · Drag gizmo to move/rotate · Right-drag to pan · Scroll to zoom
          </div>
        </div>

        {/* Right: Inspector, Atmosphere & Outliner */}
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto rounded-2xl border border-cream-200 bg-white p-4 shadow-sm lg:col-span-3">
          {/* Selected Element Inspector */}
          <div>
            <div className="flex items-center justify-between">
              <div className="font-display text-base font-bold text-forest-900">
                Properties
              </div>
              {selectedItem && (
                <span className="rounded-full bg-brass-500/20 px-2 py-0.5 text-[10px] font-semibold text-brass-600">
                  {selectedItem.type.replace('_', ' ')}
                </span>
              )}
            </div>

            {selectedItem ? (
              <div className="mt-2.5 space-y-3 rounded-xl border border-cream-200 bg-cream-50 p-3">
                <div>
                  <label className="text-[11px] font-semibold text-ink-500">Label</label>
                  <input
                    type="text"
                    value={selectedItem.label}
                    onChange={(e) =>
                      handleUpdateItem({ ...selectedItem, label: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-cream-200 bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-forest-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-ink-500">X (m)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={selectedItem.x}
                      onChange={(e) =>
                        handleUpdateItem({ ...selectedItem, x: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-cream-200 bg-white px-2 py-1 font-mono text-xs focus:border-forest-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-ink-500">Z (m)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={selectedItem.z}
                      onChange={(e) =>
                        handleUpdateItem({ ...selectedItem, z: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-lg border border-cream-200 bg-white px-2 py-1 font-mono text-xs focus:border-forest-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-ink-500">
                    <span>Rotation</span>
                    <span className="font-mono">
                      {Math.round((selectedItem.rotationY * 180) / Math.PI)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-Math.PI}
                    max={Math.PI}
                    step={0.1}
                    value={selectedItem.rotationY}
                    onChange={(e) =>
                      handleUpdateItem({
                        ...selectedItem,
                        rotationY: Number(e.target.value),
                      })
                    }
                    className="w-full accent-forest-800"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-ink-500">
                    <span>Scale</span>
                    <span className="font-mono">{selectedItem.scale.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.05}
                    value={selectedItem.scale}
                    onChange={(e) =>
                      handleUpdateItem({ ...selectedItem, scale: Number(e.target.value) })
                    }
                    className="w-full accent-forest-800"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleDuplicateItem(selectedItem.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-cream-200 bg-white py-1.5 text-xs font-semibold text-forest-900 transition hover:bg-cream-100"
                  >
                    <Copy className="h-3.5 w-3.5" /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(selectedItem.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-200 bg-white py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 rounded-xl border border-dashed border-cream-200 bg-cream-50 p-3 text-xs text-ink-500">
                Select any object in the viewport or outliner to adjust placement,
                rotation, or scale.
              </div>
            )}
          </div>

          {/* Site & Sun Controls */}
          <div className="space-y-3 border-t border-cream-200 pt-3">
            <div className="flex items-center gap-2 font-display text-base font-bold text-forest-900">
              <Sun className="h-4 w-4 text-brass-600" />
              <span>Environment & Sun</span>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-ink-500">
                Ground Surface
              </label>
              <select
                value={activeScene.groundStyle}
                onChange={(e) =>
                  setActiveScene({
                    ...activeScene,
                    groundStyle: e.target.value as GardenScene['groundStyle'],
                  })
                }
                className="mt-1 w-full rounded-lg border border-cream-200 bg-cream-50 px-2.5 py-1.5 text-xs font-semibold focus:border-forest-700 focus:outline-none"
              >
                {Object.entries(GROUND_COLORS).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-ink-500">
                  Width: {activeScene.lotWidth}m
                </label>
                <input
                  type="range"
                  min={12}
                  max={32}
                  step={2}
                  value={activeScene.lotWidth}
                  onChange={(e) =>
                    setActiveScene({ ...activeScene, lotWidth: Number(e.target.value) })
                  }
                  className="w-full accent-forest-800"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-ink-500">
                  Depth: {activeScene.lotDepth}m
                </label>
                <input
                  type="range"
                  min={12}
                  max={32}
                  step={2}
                  value={activeScene.lotDepth}
                  onChange={(e) =>
                    setActiveScene({ ...activeScene, lotDepth: Number(e.target.value) })
                  }
                  className="w-full accent-forest-800"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold text-ink-500">
                <span>Sun Elevation</span>
                <span className="font-mono">
                  {activeScene.sunElevation}°{' '}
                  {activeScene.sunElevation < 15
                    ? '(Twilight)'
                    : activeScene.sunElevation < 32
                    ? '(Golden)'
                    : '(Daylight)'}
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={80}
                value={activeScene.sunElevation}
                onChange={(e) =>
                  setActiveScene({ ...activeScene, sunElevation: Number(e.target.value) })
                }
                className="w-full accent-forest-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold text-ink-500">
                <span>Sun Azimuth</span>
                <span className="font-mono">{activeScene.sunAzimuth}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={activeScene.sunAzimuth}
                onChange={(e) =>
                  setActiveScene({ ...activeScene, sunAzimuth: Number(e.target.value) })
                }
                className="w-full accent-forest-800"
              />
            </div>
          </div>

          {/* Scene Outliner */}
          <div className="border-t border-cream-200 pt-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-wider text-ink-500">
                Scene Outliner ({activeScene.items.length})
              </div>
            </div>

            <div className="relative mt-2">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
              <input
                type="text"
                value={outlinerQuery}
                onChange={(e) => setOutlinerQuery(e.target.value)}
                placeholder="Filter scene items..."
                className="w-full rounded-lg border border-cream-200 bg-cream-50 py-1.5 pl-8 pr-2.5 text-xs focus:border-forest-700 focus:outline-none"
              />
            </div>

            <div className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1">
              {outlinerItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition ${
                    selectedId === item.id
                      ? 'bg-forest-900 font-semibold text-white shadow-sm'
                      : 'bg-cream-50 text-ink-800 hover:bg-cream-200/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="shrink-0 font-mono text-[10px] opacity-75">
                      ({item.x}, {item.z})
                    </span>
                  </button>
                  <button
                    type="button"
                    title={`Duplicate ${item.label}`}
                    onClick={() => handleDuplicateItem(item.id)}
                    className={`rounded p-1 transition ${
                      selectedId === item.id
                        ? 'text-cream-200 hover:bg-forest-800 hover:text-white'
                        : 'text-ink-500 hover:bg-white hover:text-forest-900'
                    }`}
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title={`Delete ${item.label}`}
                    onClick={() => handleDeleteItem(item.id)}
                    className={`rounded p-1 transition ${
                      selectedId === item.id
                        ? 'text-cream-200 hover:bg-red-500/30 hover:text-white'
                        : 'text-ink-500 hover:bg-red-50 hover:text-red-700'
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
