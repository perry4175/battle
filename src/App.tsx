import { Layers, Maximize, Minimize2, Minus, Plus } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { BottomBar } from './components/BottomBar';
import { ExportModal } from './components/ExportModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { OrderOfBattleView } from './components/OrderOfBattleView';
import { TitleOverlay } from './components/TitleOverlay';
import { ToolDrawer } from './components/ToolDrawer';
import { ToolRail } from './components/ToolRail';
import { TopBar } from './components/TopBar';
import { getDefaultStrength, PORTRAIT_PRESETS } from './data/factions';
import { createBlankScenario, createWaterlooScenario } from './data/waterloo';
import { battleAudio } from './engine/audio';
import { EffectsEngine } from './engine/effects';
import {
  fireUnitWeapons,
  hitTestScene,
  renderBattleCanvas,
  screenToWorld,
  type HitResult,
} from './engine/renderer';
import {
  resolveKeyframeSnapshots,
  sampleChronicleScene,
  stepAmbientFiring,
  stepCombatSimulation,
  type UnitFireTimer,
} from './engine/simulation';
import { buildTerrainCache, type TerrainCache } from './engine/terrain';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type AppMode,
  type BattleArrow,
  type BattleFlag,
  type BattleLabel,
  type BattlePortrait,
  type BattleScene,
  type BattleUnit,
  type CameraState,
  type GroundDecal,
  type Keyframe,
  type MapLayers,
  type MapPresetId,
  type PlacementConfig,
  type Selection,
  type ToolId,
} from './types/battle';

const STORAGE_KEY = 'battle-atlas-scene-v2';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneScene(s: BattleScene): BattleScene {
  return JSON.parse(JSON.stringify(s)) as BattleScene;
}

function loadInitialScene(): BattleScene {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BattleScene;
      if (parsed && Array.isArray(parsed.units) && parsed.mapPreset) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return createWaterlooScenario();
}

const DEFAULT_LAYERS: MapLayers = {
  contours: true,
  labels: true,
  grid: false,
  rain: false,
  blood: true,
  smoke: true,
  vignette: true,
  arrows: true,
  portraits: true,
  flags: true,
};

const DEFAULT_PLACEMENT: PlacementConfig = {
  faction: 'france',
  unitType: 'infantry',
  formation: 'line',
  scale: 'division',
  guns: 6,
  unitName: '',
  corps: 'I Corps',
  arrowStyle: 'advance',
  arrowWidth: 16,
  flagStyle: 'standard',
  portraitPresetId: 'napoleon',
  portraitFrame: 'epic',
  labelText: 'Grand Battery',
  labelSize: 'md',
  labelTone: 'ivory',
  effectBrush: 'cannon',
  brushSize: 22,
};

type DragState =
  | { kind: 'pan'; startSx: number; startSy: number; camX: number; camY: number }
  | { kind: 'rotate'; unitId: string }
  | { kind: 'arrowHandle'; arrowId: string; handle: 'start' | 'ctrl' | 'end' }
  | { kind: 'move'; selection: Selection; lastWx: number; lastWy: number; moved: boolean; startSnapshot: BattleScene }
  | { kind: 'marquee'; startWx: number; startWy: number }
  | { kind: 'placeUnit'; startWx: number; startWy: number }
  | { kind: 'drawArrow'; startWx: number; startWy: number }
  | { kind: 'effectDrag'; startWx: number; startWy: number; lastPaintWx: number; lastPaintWy: number }
  | null;

export function App() {
  const [showTitle, setShowTitle] = useState(true);
  const [mode, setMode] = useState<AppMode>('map');
  const [cinema, setCinema] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [scene, setScene] = useState<BattleScene>(() => loadInitialScene());
  const sceneRef = useRef<BattleScene>(scene);
  sceneRef.current = scene;

  // Undo / Redo stacks
  const [history, setHistory] = useState<{ past: BattleScene[]; future: BattleScene[] }>({
    past: [],
    future: [],
  });

  const [layers, setLayers] = useState<MapLayers>(DEFAULT_LAYERS);
  const layersRef = useRef(layers);
  layersRef.current = layers;

  const [activeTool, setActiveTool] = useState<ToolId>('select');
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [placement, setPlacement] = useState<PlacementConfig>(DEFAULT_PLACEMENT);
  const placementRef = useRef(placement);
  placementRef.current = placement;

  const [selection, setSelection] = useState<Selection | null>(null);
  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  // Simulation state
  const [simRunning, setSimRunning] = useState(false);
  const simRunningRef = useRef(simRunning);
  simRunningRef.current = simRunning;
  const [simSpeed, setSimSpeed] = useState(1);
  const simSpeedRef = useRef(simSpeed);
  simSpeedRef.current = simSpeed;
  const [autoAdvance, setAutoAdvance] = useState(true);
  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const simSnapshotRef = useRef<BattleScene | null>(null);
  const [, setHudTick] = useState(0);

  // Chronicle timeline state
  const [timelinePos, setTimelinePos] = useState(0);
  const timelinePosRef = useRef(timelinePos);
  timelinePosRef.current = timelinePos;
  const [chroniclePlaying, setChroniclePlaying] = useState(false);
  const chroniclePlayingRef = useRef(chroniclePlaying);
  chroniclePlayingRef.current = chroniclePlaying;
  const lastBurstIdxRef = useRef<number>(-1);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Camera state (mutated smoothly in ref, zoom mirrored to state for label)
  const cameraRef = useRef<CameraState>({ x: 1185, y: 785, zoom: 0.72 });
  const [zoomPct, setZoomPct] = useState(72);

  // Canvas & engines
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const effectsRef = useRef<EffectsEngine | null>(null);
  if (!effectsRef.current && typeof document !== 'undefined') {
    effectsRef.current = new EffectsEngine();
  }
  const terrainRef = useRef<TerrainCache | null>(null);
  const fireTimersRef = useRef<Map<string, UnitFireTimer>>(new Map());
  const spaceHeldRef = useRef(false);
  const dragRef = useRef<DragState>(null);
  const hoverWorldRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartWorldRef = useRef<{ x: number; y: number } | null>(null);
  const marqueeRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const simUnitsRef = useRef<BattleUnit[] | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Build / rebuild terrain cache when preset changes
  useEffect(() => {
    terrainRef.current = buildTerrainCache(scene.mapPreset);
  }, [scene.mapPreset]);

  // Sync decal canvas when scene.decals changes
  useEffect(() => {
    effectsRef.current?.rebuildDecals(scene.decals);
  }, [scene.decals]);

  // Pre-resolve Chronicle keyframe snapshots whenever scene units/keyframes change
  const keyframeSnapshots = useMemo(
    () => resolveKeyframeSnapshots(scene.units, scene.keyframes),
    [scene.units, scene.keyframes]
  );
  const keyframeSnapshotsRef = useRef(keyframeSnapshots);
  keyframeSnapshotsRef.current = keyframeSnapshots;

  // Debounced autosave to localStorage
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(scene));
      } catch {
        // Ignore quota errors if user uploads huge custom image
      }
    }, 650);
    return () => window.clearTimeout(id);
  }, [scene]);

  const commitScene = useCallback((updater: (prev: BattleScene) => BattleScene) => {
    setScene((prev) => {
      setHistory((h) => ({
        past: [...h.past.slice(-34), cloneScene(prev)],
        future: [],
      }));
      return updater(prev);
    });
  }, []);

  const pushUndoSnapshot = useCallback((snap: BattleScene) => {
    setHistory((h) => ({
      past: [...h.past.slice(-34), snap],
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      const current = cloneScene(sceneRef.current);
      setScene(previous);
      setSelection(null);
      return { past: h.past.slice(0, -1), future: [current, ...h.future.slice(0, 34)] };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      const current = cloneScene(sceneRef.current);
      setScene(next);
      setSelection(null);
      return { past: [...h.past.slice(-34), current], future: h.future.slice(1) };
    });
  }, []);

  const fitCamera = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fitZoom = Math.min(rect.width / (WORLD_WIDTH * 0.86), rect.height / (WORLD_HEIGHT * 0.84));
    const z = Math.max(0.36, Math.min(1.15, fitZoom));
    cameraRef.current = { x: 1185, y: 780, zoom: z };
    setZoomPct(Math.round(z * 100));
  }, []);

  useEffect(() => {
    fitCamera();
  }, [fitCamera]);

  const setZoomClamped = useCallback((nextZoom: number, pivotSx?: number, pivotSy?: number) => {
    const el = wrapRef.current;
    const cam = cameraRef.current;
    const clamped = Math.max(0.32, Math.min(2.6, nextZoom));
    if (el && pivotSx !== undefined && pivotSy !== undefined) {
      const rect = el.getBoundingClientRect();
      const before = screenToWorld(pivotSx, pivotSy, rect.width, rect.height, cam);
      cam.zoom = clamped;
      const after = screenToWorld(pivotSx, pivotSy, rect.width, rect.height, cam);
      cam.x += before.x - after.x;
      cam.y += before.y - after.y;
    } else {
      cam.zoom = clamped;
    }
    setZoomPct(Math.round(clamped * 100));
  }, []);

  // Trigger scripted bursts for a Chronicle keyframe
  const triggerKeyframeBursts = useCallback((kf: Keyframe | undefined) => {
    if (!kf?.bursts || !effectsRef.current) return;
    for (const b of kf.bursts) {
      if (b.kind === 'cannon') {
        const ang =
          b.x2 !== undefined && b.y2 !== undefined
            ? Math.atan2(b.y2 - b.y1, b.x2 - b.x1)
            : -Math.PI / 2;
        effectsRef.current.spawnCannonFire(b.x1, b.y1, ang, b.x2, b.y2, 1.05);
        battleAudio.playCannon(0.8);
      } else {
        const x2 = b.x2 ?? b.x1 + 55;
        const y2 = b.y2 ?? b.y1;
        const lineAng = Math.atan2(y2 - b.y1, x2 - b.x1);
        effectsRef.current.spawnMusketVolley(b.x1, b.y1, x2, y2, lineAng - Math.PI / 2, 1.15);
        battleAudio.playMusketVolley(8);
      }
    }
  }, []);

  // Main 60fps animation & simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudAccum = 0;
    let pendingDecals: GroundDecal[] = [];

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += rawDt;

      const curMode = modeRef.current;
      const curScene = sceneRef.current;
      const effects = effectsRef.current;
      const terrain = terrainRef.current;

      if (curMode !== 'oob' && effects && terrain) {
        let renderScene = curScene;

        if (curMode === 'chronicle') {
          const kfs = curScene.keyframes;
          if (chroniclePlayingRef.current && kfs.length > 1) {
            const idx = Math.floor(timelinePosRef.current);
            const dur = Math.max(2, kfs[Math.min(kfs.length - 1, idx)]?.duration ?? 5);
            const nextPos = timelinePosRef.current + (rawDt * simSpeedRef.current) / dur;
            if (nextPos >= kfs.length - 1) {
              timelinePosRef.current = kfs.length - 1;
              setTimelinePos(kfs.length - 1);
              setChroniclePlaying(false);
            } else {
              timelinePosRef.current = nextPos;
              hudAccum += rawDt;
              if (hudAccum > 0.08) {
                hudAccum = 0;
                setTimelinePos(nextPos);
              }
            }
          }
          const sampled = sampleChronicleScene(
            curScene,
            keyframeSnapshotsRef.current,
            timelinePosRef.current
          );
          renderScene = sampled.scene;
          if (sampled.activeIndex !== lastBurstIdxRef.current) {
            lastBurstIdxRef.current = sampled.activeIndex;
            if (chroniclePlayingRef.current) {
              triggerKeyframeBursts(kfs[sampled.activeIndex]);
            }
          }
          stepAmbientFiring(
            renderScene.units,
            rawDt,
            effects,
            chroniclePlayingRef.current,
            fireTimersRef.current
          );
        } else if (curMode === 'simulate' && simRunningRef.current) {
          if (!simUnitsRef.current) {
            simUnitsRef.current = curScene.units.map((u) => ({ ...u }));
          }
          stepCombatSimulation(
            simUnitsRef.current,
            rawDt * simSpeedRef.current,
            curScene.mapPreset,
            effects,
            autoAdvanceRef.current,
            (d) => {
              effects.stampDecalToCanvas(d);
              pendingDecals.push(d);
            }
          );
          renderScene = { ...curScene, units: simUnitsRef.current };
          hudAccum += rawDt;
          if (hudAccum > 0.25) {
            hudAccum = 0;
            const syncedUnits = simUnitsRef.current.map((u) => ({ ...u }));
            const batch = pendingDecals.splice(0);
            setScene((prev) => ({
              ...prev,
              units: syncedUnits,
              decals: batch.length > 0 ? [...prev.decals.slice(-600), ...batch] : prev.decals,
            }));
            setHudTick((t) => t + 1);
          }
        } else {
          if (simUnitsRef.current) {
            simUnitsRef.current = null;
          }
          stepAmbientFiring(curScene.units, rawDt, effects, false, fireTimersRef.current);
        }

        effects.step(rawDt, renderScene.burnSites, layersRef.current.smoke);

        const canvas = canvasRef.current;
        const wrap = wrapRef.current;
        if (canvas && wrap) {
          const rect = wrap.getBoundingClientRect();
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const cw = Math.max(1, Math.floor(rect.width * dpr));
          const ch = Math.max(1, Math.floor(rect.height * dpr));
          if (canvas.width !== cw || canvas.height !== ch) {
            canvas.width = cw;
            canvas.height = ch;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.save();
            ctx.scale(dpr, dpr);
            renderBattleCanvas(
              ctx,
              rect.width,
              rect.height,
              renderScene,
              terrain,
              effects,
              cameraRef.current,
              layersRef.current,
              elapsed,
              {
                activeTool: activeToolRef.current,
                placement: placementRef.current,
                hoverWorld: hoverWorldRef.current,
                dragStartWorld: dragStartWorldRef.current,
                marquee: marqueeRef.current,
                selection: selectionRef.current,
                hideGizmos: curMode === 'chronicle' || cinema,
              }
            );
            ctx.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [cinema, triggerKeyframeBursts]);

  // Mode transition cleanup
  const handleModeChange = useCallback(
    (next: AppMode) => {
      if (mode === 'simulate' && next !== 'simulate') {
        if (simRunning) setSimRunning(false);
        simUnitsRef.current = null;
        if (next === 'map') simSnapshotRef.current = null;
      }
      if (mode === 'chronicle' && next !== 'chronicle') {
        setChroniclePlaying(false);
      }
      if (next === 'simulate' && !simSnapshotRef.current) {
        simSnapshotRef.current = cloneScene(sceneRef.current);
      }
      if (next === 'chronicle') {
        setSelection(null);
        setDrawerOpen(false);
        lastBurstIdxRef.current = -1;
      }
      setMode(next);
    },
    [mode, simRunning]
  );

  // Selection CRUD helpers
  const updateUnit = useCallback((id: string, patch: Partial<BattleUnit>) => {
    setScene((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
    if (simUnitsRef.current) {
      simUnitsRef.current = simUnitsRef.current.map((u) =>
        u.id === id ? { ...u, ...patch } : u
      );
    }
  }, []);

  const updateArrow = useCallback((id: string, patch: Partial<BattleArrow>) => {
    setScene((prev) => ({
      ...prev,
      arrows: prev.arrows.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const updateFlag = useCallback((id: string, patch: Partial<BattleFlag>) => {
    setScene((prev) => ({
      ...prev,
      flags: prev.flags.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  }, []);

  const updatePortrait = useCallback((id: string, patch: Partial<BattlePortrait>) => {
    setScene((prev) => ({
      ...prev,
      portraits: prev.portraits.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const updateLabel = useCallback((id: string, patch: Partial<BattleLabel>) => {
    setScene((prev) => ({
      ...prev,
      labels: prev.labels.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }, []);

  const deleteSelected = useCallback(() => {
    const sel = selectionRef.current;
    if (!sel || sel.ids.length === 0) return;
    const idSet = new Set(sel.ids);
    commitScene((prev) => {
      if (sel.kind === 'unit') return { ...prev, units: prev.units.filter((u) => !idSet.has(u.id)) };
      if (sel.kind === 'arrow') return { ...prev, arrows: prev.arrows.filter((a) => !idSet.has(a.id)) };
      if (sel.kind === 'flag') return { ...prev, flags: prev.flags.filter((f) => !idSet.has(f.id)) };
      if (sel.kind === 'portrait') return { ...prev, portraits: prev.portraits.filter((p) => !idSet.has(p.id)) };
      return { ...prev, labels: prev.labels.filter((l) => !idSet.has(l.id)) };
    });
    setSelection(null);
  }, [commitScene]);

  const duplicateSelected = useCallback(() => {
    const sel = selectionRef.current;
    if (!sel || sel.ids.length === 0) return;
    const idSet = new Set(sel.ids);
    const newIds: string[] = [];
    commitScene((prev) => {
      if (sel.kind === 'unit') {
        const copies = prev.units
          .filter((u) => idSet.has(u.id))
          .map((u) => {
            const nid = uid('u');
            newIds.push(nid);
            return { ...u, id: nid, x: u.x + 42, y: u.y + 32, targetX: null, targetY: null };
          });
        return { ...prev, units: [...prev.units, ...copies] };
      }
      if (sel.kind === 'arrow') {
        const copies = prev.arrows
          .filter((a) => idSet.has(a.id))
          .map((a) => {
            const nid = uid('ar');
            newIds.push(nid);
            return { ...a, id: nid, x1: a.x1 + 35, y1: a.y1 + 25, cx: a.cx + 35, cy: a.cy + 25, x2: a.x2 + 35, y2: a.y2 + 25 };
          });
        return { ...prev, arrows: [...prev.arrows, ...copies] };
      }
      if (sel.kind === 'flag') {
        const copies = prev.flags
          .filter((f) => idSet.has(f.id))
          .map((f) => {
            const nid = uid('fl');
            newIds.push(nid);
            return { ...f, id: nid, x: f.x + 36, y: f.y + 24 };
          });
        return { ...prev, flags: [...prev.flags, ...copies] };
      }
      if (sel.kind === 'portrait') {
        const copies = prev.portraits
          .filter((p) => idSet.has(p.id))
          .map((p) => {
            const nid = uid('pt');
            newIds.push(nid);
            return { ...p, id: nid, x: p.x + 48, y: p.y + 32, anchorX: null, anchorY: null };
          });
        return { ...prev, portraits: [...prev.portraits, ...copies] };
      }
      const copies = prev.labels
        .filter((l) => idSet.has(l.id))
        .map((l) => {
          const nid = uid('lb');
          newIds.push(nid);
          return { ...l, id: nid, x: l.x + 36, y: l.y + 28 };
        });
      return { ...prev, labels: [...prev.labels, ...copies] };
    });
    if (newIds.length > 0) setSelection({ kind: sel.kind, ids: newIds });
  }, [commitScene]);

  const fireSelected = useCallback(() => {
    const sel = selectionRef.current;
    const effects = effectsRef.current;
    if (!sel || sel.kind !== 'unit' || !effects) return;
    const idSet = new Set(sel.ids);
    let firedCannon = false;
    let firedVolley = false;
    for (const u of sceneRef.current.units) {
      if (!idSet.has(u.id)) continue;
      fireTimersRef.current.set(u.id, { cooldown: 1.6, flash: 0.9 });
      fireUnitWeapons(u, effects, undefined, (ix, iy) => {
        battleAudio.playImpact();
        const d: GroundDecal = {
          id: uid('dc'),
          kind: 'crater',
          x: ix,
          y: iy,
          radius: 11,
          seed: Math.floor(Math.random() * 1e9),
          alpha: 0.65,
        };
        effects.stampDecalToCanvas(d);
        setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-600), d] }));
      });
      if (u.type === 'artillery') firedCannon = true;
      else firedVolley = true;
    }
    if (firedCannon) battleAudio.playCannon(1.0);
    if (firedVolley) battleAudio.playMusketVolley(8);
  }, []);

  const selectTool = useCallback((tool: ToolId) => {
    setActiveTool(tool);
    if (tool === 'select' || tool === 'pan') {
      setDrawerOpen(false);
    } else {
      setDrawerOpen(true);
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.code === 'Space' && !inInput) {
        e.preventDefault();
        spaceHeldRef.current = true;
        return;
      }
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (cinema) setCinema(false);
        else if (exportOpen) setExportOpen(false);
        else setSelection(null);
      } else if (k === 'delete' || k === 'backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (k === 'h') {
        setCinema((c) => !c);
      } else if (k === 'v') selectTool('select');
      else if (k === 'u') selectTool('unit');
      else if (k === 'a') selectTool('arrow');
      else if (k === 'f') selectTool('flag');
      else if (k === 'p') selectTool('portrait');
      else if (k === 't') selectTool('label');
      else if (k === 'e') selectTool('effect');
      else if (k === 'm') selectTool('order');
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceHeldRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [cinema, deleteSelected, duplicateSelected, exportOpen, redo, selectTool, undo]);

  // Apply continuous effect brush at world coordinate
  const applyBrushStroke = useCallback((wx: number, wy: number) => {
    const effects = effectsRef.current;
    if (!effects) return;
    const cfg = placementRef.current;
    const r = cfg.brushSize;
    if (cfg.effectBrush === 'blood') {
      const d: GroundDecal = {
        id: uid('dc'),
        kind: 'blood',
        x: wx + (Math.random() - 0.5) * r * 0.4,
        y: wy + (Math.random() - 0.5) * r * 0.4,
        radius: r * (0.65 + Math.random() * 0.45),
        seed: Math.floor(Math.random() * 1e9),
        alpha: 0.78,
      };
      effects.stampDecalToCanvas(d);
      setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-800), d] }));
    } else if (cfg.effectBrush === 'crater') {
      const d: GroundDecal = {
        id: uid('dc'),
        kind: 'crater',
        x: wx,
        y: wy,
        radius: r * 0.65,
        seed: Math.floor(Math.random() * 1e9),
        alpha: 0.78,
      };
      effects.stampDecalToCanvas(d);
      effects.spawnImpact(wx, wy, 0.7);
      battleAudio.playImpact();
      setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-800), d] }));
    } else if (cfg.effectBrush === 'smoke') {
      effects.spawnSmokePuff(wx, wy, r * 1.15);
    } else if (cfg.effectBrush === 'dust') {
      effects.spawnDust(wx, wy, r);
    } else if (cfg.effectBrush === 'eraser') {
      setScene((prev) => ({
        ...prev,
        decals: prev.decals.filter((d) => Math.hypot(d.x - wx, d.y - wy) > r * 1.2),
        burnSites: prev.burnSites.filter((b) => Math.hypot(b.x - wx, b.y - wy) > r * 1.4),
      }));
    }
  }, []);

  // Pointer handlers on canvas
  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (layersOpen) setLayersOpen(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const world = screenToWorld(sx, sy, rect.width, rect.height, cameraRef.current);
    hoverWorldRef.current = world;

    // Middle click, right click, Space held, or Pan tool -> pan
    if (
      e.button === 1 ||
      e.button === 2 ||
      spaceHeldRef.current ||
      activeTool === 'pan' ||
      mode === 'chronicle'
    ) {
      dragRef.current = {
        kind: 'pan',
        startSx: sx,
        startSy: sy,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
      };
      return;
    }

    if (e.button !== 0) return;

    if (activeTool === 'unit') {
      dragStartWorldRef.current = world;
      dragRef.current = { kind: 'placeUnit', startWx: world.x, startWy: world.y };
      return;
    }

    if (activeTool === 'arrow') {
      dragStartWorldRef.current = world;
      dragRef.current = { kind: 'drawArrow', startWx: world.x, startWy: world.y };
      return;
    }

    if (activeTool === 'flag') {
      const nf: BattleFlag = {
        id: uid('fl'),
        faction: placement.faction,
        x: world.x,
        y: world.y,
        scale: placement.flagStyle === 'pennant' ? 0.72 : 1.05,
        style: placement.flagStyle,
      };
      commitScene((prev) => ({ ...prev, flags: [...prev.flags, nf] }));
      setSelection({ kind: 'flag', ids: [nf.id] });
      battleAudio.playPlace();
      return;
    }

    if (activeTool === 'portrait') {
      const preset =
        PORTRAIT_PRESETS.find((p) => p.id === placement.portraitPresetId) ??
        PORTRAIT_PRESETS[0];
      const np: BattlePortrait = {
        id: uid('pt'),
        presetId: preset.id,
        name: preset.name,
        title: preset.title,
        faction: preset.faction,
        imageUrl: preset.imageUrl,
        x: world.x,
        y: world.y,
        scale: 0.9,
        frameStyle: placement.portraitFrame,
        visible: true,
      };
      commitScene((prev) => ({ ...prev, portraits: [...prev.portraits, np] }));
      setSelection({ kind: 'portrait', ids: [np.id] });
      battleAudio.playPlace();
      return;
    }

    if (activeTool === 'label') {
      const text = placement.labelText.trim() || 'Battle Label';
      const nl: BattleLabel = {
        id: uid('lb'),
        text,
        x: world.x,
        y: world.y,
        size: placement.labelSize,
        tone: placement.labelTone,
        faction: placement.faction,
      };
      commitScene((prev) => ({ ...prev, labels: [...prev.labels, nl] }));
      setSelection({ kind: 'label', ids: [nl.id] });
      battleAudio.playPlace();
      return;
    }

    if (activeTool === 'effect') {
      if (placement.effectBrush === 'fire') {
        commitScene((prev) => ({
          ...prev,
          burnSites: [...prev.burnSites, { id: uid('bn'), x: world.x, y: world.y, intensity: 1.05 }],
        }));
        battleAudio.playPlace();
        return;
      }
      if (placement.effectBrush === 'cannon' || placement.effectBrush === 'volley') {
        dragStartWorldRef.current = world;
        dragRef.current = {
          kind: 'effectDrag',
          startWx: world.x,
          startWy: world.y,
          lastPaintWx: world.x,
          lastPaintWy: world.y,
        };
        return;
      }
      pushUndoSnapshot(cloneScene(sceneRef.current));
      applyBrushStroke(world.x, world.y);
      dragRef.current = {
        kind: 'effectDrag',
        startWx: world.x,
        startWy: world.y,
        lastPaintWx: world.x,
        lastPaintWy: world.y,
      };
      return;
    }

    if (activeTool === 'order') {
      const sel = selectionRef.current;
      if (sel?.kind === 'unit' && sel.ids.length > 0) {
        const idSet = new Set(sel.ids);
        const count = sel.ids.length;
        setScene((prev) => {
          let idx = 0;
          return {
            ...prev,
            units: prev.units.map((u) => {
              if (!idSet.has(u.id)) return u;
              const offset = count > 1 ? (idx++ - (count - 1) / 2) * 58 : 0;
              return { ...u, targetX: world.x + offset, targetY: world.y };
            }),
          };
        });
        if (simUnitsRef.current) {
          let idx = 0;
          simUnitsRef.current = simUnitsRef.current.map((u) => {
            if (!idSet.has(u.id)) return u;
            const offset = count > 1 ? (idx++ - (count - 1) / 2) * 58 : 0;
            return { ...u, targetX: world.x + offset, targetY: world.y };
          });
        }
        battleAudio.playPlace();
        notify('March order assigned');
      } else {
        notify('Select one or more units first');
      }
      return;
    }

    // Select & Move tool
    const hit: HitResult = hitTestScene(
      world.x,
      world.y,
      sceneRef.current,
      layersRef.current,
      selectionRef.current,
      cameraRef.current.zoom
    );

    if (!hit) {
      setSelection(null);
      marqueeRef.current = { x1: world.x, y1: world.y, x2: world.x, y2: world.y };
      dragRef.current = { kind: 'marquee', startWx: world.x, startWy: world.y };
      return;
    }

    if (hit.type === 'rotateHandle') {
      pushUndoSnapshot(cloneScene(sceneRef.current));
      dragRef.current = { kind: 'rotate', unitId: hit.unitId };
      return;
    }

    if (hit.type === 'arrowHandle') {
      pushUndoSnapshot(cloneScene(sceneRef.current));
      dragRef.current = { kind: 'arrowHandle', arrowId: hit.arrowId, handle: hit.handle };
      return;
    }

    let nextSel: Selection;
    const prevSel = selectionRef.current;
    if (
      e.shiftKey &&
      hit.type === 'unit' &&
      prevSel?.kind === 'unit'
    ) {
      const exists = prevSel.ids.includes(hit.id);
      const ids = exists ? prevSel.ids.filter((id) => id !== hit.id) : [...prevSel.ids, hit.id];
      nextSel = { kind: 'unit', ids };
    } else if (prevSel?.kind === hit.type && prevSel.ids.includes(hit.id)) {
      nextSel = prevSel;
    } else {
      nextSel = { kind: hit.type, ids: [hit.id] };
    }
    setSelection(nextSel.ids.length > 0 ? nextSel : null);
    dragRef.current = {
      kind: 'move',
      selection: nextSel,
      lastWx: world.x,
      lastWy: world.y,
      moved: false,
      startSnapshot: cloneScene(sceneRef.current),
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const world = screenToWorld(sx, sy, rect.width, rect.height, cameraRef.current);
    hoverWorldRef.current = world;

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      const cam = cameraRef.current;
      cam.x = drag.camX - (sx - drag.startSx) / cam.zoom;
      cam.y = drag.camY - (sy - drag.startSy) / cam.zoom;
      return;
    }

    if (drag.kind === 'rotate') {
      const u = sceneRef.current.units.find((item) => item.id === drag.unitId);
      if (!u) return;
      let ang = Math.atan2(world.y - u.y, world.x - u.x);
      if (e.shiftKey) {
        const step = Math.PI / 12;
        ang = Math.round(ang / step) * step;
      }
      updateUnit(u.id, { angle: ang });
      return;
    }

    if (drag.kind === 'arrowHandle') {
      if (drag.handle === 'start') updateArrow(drag.arrowId, { x1: world.x, y1: world.y });
      else if (drag.handle === 'ctrl') updateArrow(drag.arrowId, { cx: world.x, cy: world.y });
      else updateArrow(drag.arrowId, { x2: world.x, y2: world.y });
      return;
    }

    if (drag.kind === 'move') {
      const dx = world.x - drag.lastWx;
      const dy = world.y - drag.lastWy;
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
      if (!drag.moved) {
        pushUndoSnapshot(drag.startSnapshot);
        drag.moved = true;
      }
      drag.lastWx = world.x;
      drag.lastWy = world.y;
      const idSet = new Set(drag.selection.ids);
      setScene((prev) => {
        if (drag.selection.kind === 'unit') {
          return {
            ...prev,
            units: prev.units.map((u) => (idSet.has(u.id) ? { ...u, x: u.x + dx, y: u.y + dy } : u)),
          };
        }
        if (drag.selection.kind === 'arrow') {
          return {
            ...prev,
            arrows: prev.arrows.map((a) =>
              idSet.has(a.id)
                ? { ...a, x1: a.x1 + dx, y1: a.y1 + dy, cx: a.cx + dx, cy: a.cy + dy, x2: a.x2 + dx, y2: a.y2 + dy }
                : a
            ),
          };
        }
        if (drag.selection.kind === 'flag') {
          return {
            ...prev,
            flags: prev.flags.map((f) => (idSet.has(f.id) ? { ...f, x: f.x + dx, y: f.y + dy } : f)),
          };
        }
        if (drag.selection.kind === 'portrait') {
          return {
            ...prev,
            portraits: prev.portraits.map((p) => (idSet.has(p.id) ? { ...p, x: p.x + dx, y: p.y + dy } : p)),
          };
        }
        return {
          ...prev,
          labels: prev.labels.map((l) => (idSet.has(l.id) ? { ...l, x: l.x + dx, y: l.y + dy } : l)),
        };
      });
      if (drag.selection.kind === 'unit' && simUnitsRef.current) {
        simUnitsRef.current = simUnitsRef.current.map((u) =>
          idSet.has(u.id) ? { ...u, x: u.x + dx, y: u.y + dy } : u
        );
      }
      return;
    }

    if (drag.kind === 'marquee') {
      marqueeRef.current = { x1: drag.startWx, y1: drag.startWy, x2: world.x, y2: world.y };
      return;
    }

    if (drag.kind === 'effectDrag') {
      const brush = placementRef.current.effectBrush;
      if (brush === 'cannon' || brush === 'volley') return;
      const spacing = Math.max(8, placementRef.current.brushSize * 0.55);
      if (Math.hypot(world.x - drag.lastPaintWx, world.y - drag.lastPaintWy) >= spacing) {
        drag.lastPaintWx = world.x;
        drag.lastPaintWy = world.y;
        applyBrushStroke(world.x, world.y);
      }
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    const drag = dragRef.current;
    const world = hoverWorldRef.current;
    dragRef.current = null;
    dragStartWorldRef.current = null;

    if (!drag || !world) {
      marqueeRef.current = null;
      return;
    }

    if (drag.kind === 'marquee' && marqueeRef.current) {
      const m = marqueeRef.current;
      marqueeRef.current = null;
      const minX = Math.min(m.x1, m.x2);
      const maxX = Math.max(m.x1, m.x2);
      const minY = Math.min(m.y1, m.y2);
      const maxY = Math.max(m.y1, m.y2);
      if (maxX - minX > 10 || maxY - minY > 10) {
        const ids = sceneRef.current.units
          .filter(
            (u) =>
              u.visible !== false &&
              u.status !== 'destroyed' &&
              u.x >= minX &&
              u.x <= maxX &&
              u.y >= minY &&
              u.y <= maxY
          )
          .map((u) => u.id);
        setSelection(ids.length > 0 ? { kind: 'unit', ids } : null);
      }
      return;
    }

    if (drag.kind === 'placeUnit') {
      const cfg = placementRef.current;
      const dx = world.x - drag.startWx;
      const dy = world.y - drag.startWy;
      const angle =
        Math.hypot(dx, dy) > 10
          ? Math.atan2(dy, dx)
          : cfg.faction === 'france'
            ? -Math.PI / 2
            : Math.PI / 2;
      const def = getDefaultStrength(cfg.unitType, cfg.scale);
      const count = sceneRef.current.units.length + 1;
      const typeTitle =
        cfg.unitType === 'hq'
          ? 'HQ'
          : cfg.unitType.charAt(0).toUpperCase() + cfg.unitType.slice(1);
      const nu: BattleUnit = {
        id: uid('u'),
        name: cfg.unitName.trim() || `${count} ${typeTitle}`,
        corps: cfg.corps.trim() || 'Reserve',
        faction: cfg.faction,
        type: cfg.unitType,
        formation:
          cfg.unitType === 'infantry' || cfg.unitType === 'guard'
            ? cfg.formation
            : 'line',
        scale: cfg.scale,
        guns: cfg.unitType === 'artillery' ? cfg.guns : undefined,
        x: drag.startWx,
        y: drag.startWy,
        angle,
        strength: def.strength,
        maxStrength: def.strength,
        morale: 92,
        status: 'steady',
        visible: true,
      };
      commitScene((prev) => ({ ...prev, units: [...prev.units, nu] }));
      setSelection({ kind: 'unit', ids: [nu.id] });
      battleAudio.playPlace();
      return;
    }

    if (drag.kind === 'drawArrow') {
      const dx = world.x - drag.startWx;
      const dy = world.y - drag.startWy;
      if (Math.hypot(dx, dy) < 22) return;
      const mx = (drag.startWx + world.x) / 2;
      const my = (drag.startWy + world.y) / 2;
      const na: BattleArrow = {
        id: uid('ar'),
        faction: placementRef.current.faction,
        style: placementRef.current.arrowStyle,
        x1: drag.startWx,
        y1: drag.startWy,
        cx: mx - dy * 0.14,
        cy: my + dx * 0.14,
        x2: world.x,
        y2: world.y,
        width: placementRef.current.arrowWidth,
        opacity: 0.8,
        progress: 1,
      };
      commitScene((prev) => ({ ...prev, arrows: [...prev.arrows, na] }));
      setSelection({ kind: 'arrow', ids: [na.id] });
      battleAudio.playPlace();
      return;
    }

    if (drag.kind === 'effectDrag' && effectsRef.current) {
      const brush = placementRef.current.effectBrush;
      const effects = effectsRef.current;
      if (brush === 'cannon') {
        const dist = Math.hypot(world.x - drag.startWx, world.y - drag.startWy);
        const ang = dist > 18 ? Math.atan2(world.y - drag.startWy, world.x - drag.startWx) : -Math.PI / 2;
        effects.spawnCannonFire(
          drag.startWx,
          drag.startWy,
          ang,
          dist > 18 ? world.x : undefined,
          dist > 18 ? world.y : undefined,
          1.15,
          (ix, iy) => {
            battleAudio.playImpact();
            const d: GroundDecal = {
              id: uid('dc'),
              kind: 'crater',
              x: ix,
              y: iy,
              radius: 13,
              seed: Math.floor(Math.random() * 1e9),
              alpha: 0.72,
            };
            effects.stampDecalToCanvas(d);
            setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-800), d] }));
          }
        );
        battleAudio.playCannon(1.0);
      } else if (brush === 'volley') {
        const dist = Math.hypot(world.x - drag.startWx, world.y - drag.startWy);
        if (dist < 14) {
          effects.spawnMusketVolley(drag.startWx - 32, drag.startWy, drag.startWx + 32, drag.startWy, -Math.PI / 2, 1.2);
        } else {
          const lineAng = Math.atan2(world.y - drag.startWy, world.x - drag.startWx);
          effects.spawnMusketVolley(drag.startWx, drag.startWy, world.x, world.y, lineAng - Math.PI / 2, 1.25);
        }
        battleAudio.playMusketVolley(9);
      }
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setZoomClamped(cameraRef.current.zoom * factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  // Chronicle actions
  const activeKeyframeIndex = useMemo(() => {
    if (scene.keyframes.length === 0) return 0;
    const idxA = Math.floor(timelinePos);
    const rawT = timelinePos - idxA;
    return rawT > 0.35 ? Math.min(scene.keyframes.length - 1, idxA + 1) : idxA;
  }, [scene.keyframes.length, timelinePos]);

  const handleAddKeyframe = () => {
    const nextNum = scene.keyframes.length + 1;
    const overrides: Keyframe['units'] = {};
    for (const u of scene.units) {
      overrides[u.id] = {
        x: u.x,
        y: u.y,
        angle: u.angle,
        formation: u.formation,
        strength: u.strength,
        status: u.status,
        firing: u.firing,
        visible: u.visible,
      };
    }
    const nk: Keyframe = {
      id: uid('kf'),
      timeLabel: `Phase ${nextNum}`,
      title: `Stage ${nextNum}`,
      caption: 'Recorded snapshot of the current battlefield.',
      duration: 5,
      units: overrides,
      arrows: scene.arrows.map((a) => ({ ...a })),
      burnSites: scene.burnSites.map((b) => ({ ...b })),
    };
    commitScene((prev) => ({ ...prev, keyframes: [...prev.keyframes, nk] }));
    const nextIdx = scene.keyframes.length;
    timelinePosRef.current = nextIdx;
    setTimelinePos(nextIdx);
    notify('Keyframe added');
  };

  // Export & Scenario handlers
  const handleExportPng = (fullMap: boolean) => {
    const terrain = terrainRef.current;
    const effects = effectsRef.current;
    if (!terrain || !effects) return;

    const exportScene =
      mode === 'chronicle'
        ? sampleChronicleScene(scene, keyframeSnapshots, timelinePos).scene
        : scene;

    const out = document.createElement('canvas');
    if (fullMap) {
      out.width = WORLD_WIDTH;
      out.height = WORLD_HEIGHT;
      const ctx = out.getContext('2d')!;
      renderBattleCanvas(
        ctx,
        WORLD_WIDTH,
        WORLD_HEIGHT,
        exportScene,
        terrain,
        effects,
        { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, zoom: 1 },
        layers,
        performance.now() / 1000,
        {
          activeTool: 'select',
          placement,
          hoverWorld: null,
          dragStartWorld: null,
          marquee: null,
          selection: null,
          hideGizmos: true,
        }
      );
    } else {
      const wrap = wrapRef.current;
      const w = Math.max(1280, Math.floor((wrap?.clientWidth ?? 1280) * 1.5));
      const h = Math.max(720, Math.floor((wrap?.clientHeight ?? 720) * 1.5));
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d')!;
      const scaleFactor = w / Math.max(1, wrap?.clientWidth ?? 1280);
      renderBattleCanvas(
        ctx,
        w,
        h,
        exportScene,
        terrain,
        effects,
        {
          x: cameraRef.current.x,
          y: cameraRef.current.y,
          zoom: cameraRef.current.zoom * scaleFactor,
        },
        layers,
        performance.now() / 1000,
        {
          activeTool: 'select',
          placement,
          hoverWorld: null,
          dragStartWorld: null,
          marquee: null,
          selection: null,
          hideGizmos: true,
        }
      );
    }

    const link = document.createElement('a');
    link.download = `${scene.title.toLowerCase().replace(/\s+/g, '-') || 'battle-atlas'}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    notify('PNG exported');
    setExportOpen(false);
  };

  const handleSaveJson = () => {
    const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${scene.title.toLowerCase().replace(/\s+/g, '-') || 'battle-atlas'}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    notify('Scenario saved');
  };

  const handleLoadJson = (raw: string) => {
    try {
      const parsed = JSON.parse(raw) as BattleScene;
      if (!parsed || !Array.isArray(parsed.units)) throw new Error('Invalid');
      commitScene(() => parsed);
      setSelection(null);
      timelinePosRef.current = 0;
      setTimelinePos(0);
      notify('Scenario loaded');
      setExportOpen(false);
    } catch {
      notify('Could not read scenario file');
    }
  };

  const handleUploadPortrait = (dataUrl: string, name: string) => {
    const cam = cameraRef.current;
    const np: BattlePortrait = {
      id: uid('pt'),
      presetId: 'custom',
      name: name || 'Commander',
      title: 'Custom Portrait',
      faction: placement.faction,
      imageUrl: dataUrl,
      x: cam.x,
      y: cam.y,
      scale: 0.92,
      frameStyle: placement.portraitFrame,
      visible: true,
    };
    commitScene((prev) => ({ ...prev, portraits: [...prev.portraits, np] }));
    setSelection({ kind: 'portrait', ids: [np.id] });
    notify('Portrait added to map');
  };

  const handleSwitchPreset = (preset: MapPresetId, keepUnits: boolean) => {
    if (keepUnits) {
      commitScene((prev) => ({ ...prev, mapPreset: preset, customMapUrl: null }));
    } else {
      commitScene(() => createBlankScenario(preset));
      setSelection(null);
      effectsRef.current?.clearTransient();
      timelinePosRef.current = 0;
      setTimelinePos(0);
    }
    notify(`Switched to ${preset === 'waterloo' ? 'Waterloo 1815' : preset === 'plains' ? 'Open Plains' : 'Dark Board'}`);
  };

  const handleResetWaterloo = () => {
    const fresh = createWaterlooScenario();
    setSimRunning(false);
    simUnitsRef.current = null;
    simSnapshotRef.current = cloneScene(fresh);
    setChroniclePlaying(false);
    timelinePosRef.current = 0;
    setTimelinePos(0);
    lastBurstIdxRef.current = -1;
    effectsRef.current?.clearTransient();
    commitScene(() => fresh);
    setSelection(null);
    fitCamera();
    notify('Waterloo 1815 restored');
  };

  const prussiansHidden = scene.units.some((u) => u.faction === 'prussia' && u.visible === false);
  const togglePrussians = () => {
    const show = prussiansHidden;
    commitScene((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.faction === 'prussia' ? { ...u, visible: show } : u)),
      portraits: prev.portraits.map((p) => (p.faction === 'prussia' ? { ...p, visible: show } : p)),
    }));
  };

  const canvasCursor =
    activeTool === 'pan' || mode === 'chronicle'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair';

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0b0c0e] text-[#f1ece1]">
      {!cinema && (
        <TopBar
          mode={mode}
          onModeChange={handleModeChange}
          onOpenExport={() => setExportOpen(true)}
        />
      )}

      {mode === 'oob' ? (
        <OrderOfBattleView
          title={scene.title}
          subtitle={scene.subtitle}
          units={scene.units}
          onFocusUnit={(u) => {
            setMode('map');
            cameraRef.current = { x: u.x, y: u.y, zoom: 1.25 };
            setZoomPct(125);
            if (u.visible === false) {
              updateUnit(u.id, { visible: true });
            }
            setSelection({ kind: 'unit', ids: [u.id] });
          }}
        />
      ) : (
        <div className="flex-1 min-h-0 flex relative overflow-hidden">
          {!cinema && mode !== 'chronicle' && (
            <ToolRail
              activeTool={activeTool}
              onSelectTool={selectTool}
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
              onUndo={undo}
              onRedo={redo}
              muted={muted}
              onToggleMute={() => {
                const next = !muted;
                setMuted(next);
                battleAudio.setMuted(next);
              }}
              onEnterCinema={() => setCinema(true)}
            />
          )}

          {!cinema && mode !== 'chronicle' && drawerOpen && (
            <ToolDrawer
              activeTool={activeTool}
              config={placement}
              onChange={(patch) => setPlacement((p) => ({ ...p, ...patch }))}
              onClose={() => {
                setDrawerOpen(false);
                setActiveTool('select');
              }}
              onUploadPortrait={handleUploadPortrait}
              onClearDecals={() => {
                commitScene((prev) => ({ ...prev, decals: [] }));
                notify('Ground marks cleared');
              }}
              onClearFires={() => {
                commitScene((prev) => ({ ...prev, burnSites: [] }));
                notify('Fires cleared');
              }}
            />
          )}

          {/* Main interactive battlefield canvas */}
          <main ref={wrapRef} className="flex-1 min-w-0 relative overflow-hidden bg-[#090a0c]">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                hoverWorldRef.current = null;
              }}
              onWheel={handleWheel}
              onContextMenu={(e) => e.preventDefault()}
              className={`block w-full h-full touch-none select-none ${canvasCursor}`}
            />

            {/* Floating top-left map title & layers menu */}
            {!cinema && (
              <div className="absolute top-3.5 left-3.5 z-10 flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setLayersOpen((o) => !o)}
                    aria-expanded={layersOpen}
                    className="h-9 px-3.5 rounded bg-[#0e1014]/88 hover:bg-[#161920] border border-[#c8a65e]/25 backdrop-blur-sm flex items-center gap-2.5 text-xs text-[#f1ece1] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#c8a65e]" />
                    <span className="font-[var(--font-display)] tracking-[0.06em] font-semibold">
                      {scene.title}
                    </span>
                    <span aria-hidden="true" className="text-[#787060]">·</span>
                    <span className="text-[#b8b09f]">{scene.subtitle}</span>
                  </button>

                  {layersOpen && (
                    <div className="mt-1.5 w-52 rounded bg-[#111318]/96 border border-[#c8a65e]/25 backdrop-blur-md p-2.5 shadow-xl space-y-1 text-xs">
                      {(
                        [
                          ['contours', 'Contour Lines'],
                          ['labels', 'Place & Unit Names'],
                          ['arrows', 'Maneuver Arrows'],
                          ['flags', 'Faction Flags'],
                          ['portraits', 'Commander Portraits'],
                          ['blood', 'Blood & Craters'],
                          ['smoke', 'Smoke & Fire'],
                          ['rain', '1815 Waterloo Rain'],
                          ['grid', 'Tactical Grid'],
                          ['vignette', 'Cinematic Vignette'],
                        ] as Array<[keyof MapLayers, string]>
                      ).map(([key, label]) => (
                        <label
                          key={key}
                          className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-white/[0.05] cursor-pointer text-[#e0d9ca]"
                        >
                          <span>{label}</span>
                          <input
                            type="checkbox"
                            checked={layers[key]}
                            onChange={(e) =>
                              setLayers((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                            className="accent-[#c8a65e] cursor-pointer"
                          />
                        </label>
                      ))}
                      {scene.mapPreset === 'waterloo' && mode !== 'chronicle' && (
                        <div className="pt-1.5 mt-1 border-t border-white/[0.08]">
                          <button
                            type="button"
                            onClick={() => {
                              togglePrussians();
                              setLayersOpen(false);
                            }}
                            className="w-full py-1.5 px-2 rounded bg-white/[0.06] hover:bg-white/[0.11] text-[#f1ece1] cursor-pointer text-center"
                          >
                            {prussiansHidden ? 'Deploy Prussian Army' : 'Hide Prussian Army'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Floating top-right Hide Panels trigger in Chronicle mode */}
            {!cinema && mode === 'chronicle' && (
              <div className="absolute top-3.5 right-3.5 z-10">
                <button
                  type="button"
                  onClick={() => setCinema(true)}
                  className="h-9 px-3.5 rounded bg-[#0e1014]/88 hover:bg-[#161920] border border-[#c8a65e]/25 backdrop-blur-sm text-xs text-[#e6dfd0] cursor-pointer transition-colors whitespace-nowrap"
                >
                  Hide Panels
                </button>
              </div>
            )}

            {/* Floating Cinema mode exit & play trigger */}
            {cinema && (
              <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                {mode === 'chronicle' && (
                  <button
                    type="button"
                    onClick={() => setChroniclePlaying((p) => !p)}
                    className="px-3.5 py-1.5 rounded bg-black/65 hover:bg-black/85 border border-[#c8a65e]/40 text-xs text-[#f3ede0] cursor-pointer"
                  >
                    {chroniclePlaying ? 'Pause' : 'Play'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCinema(false)}
                  className="px-3.5 py-1.5 rounded bg-black/65 hover:bg-black/85 border border-[#c8a65e]/40 text-xs text-[#f3ede0] flex items-center gap-1.5 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  Show Panels
                </button>
              </div>
            )}

            {/* Bottom-right zoom cluster */}
            {!cinema && (
              <div className="absolute bottom-3.5 right-3.5 z-10 flex items-center bg-[#0e1014]/88 border border-[#c8a65e]/22 rounded backdrop-blur-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setZoomClamped(cameraRef.current.zoom / 1.18)}
                  aria-label="Zoom out"
                  className="w-8 h-8 flex items-center justify-center text-[#c9c1b0] hover:text-[#f5f0e4] hover:bg-white/[0.06] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-[11px] font-[var(--font-mono)] tabular-nums text-[#d8d0c0] select-none min-w-[44px] text-center">
                  {zoomPct}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomClamped(cameraRef.current.zoom * 1.18)}
                  aria-label="Zoom in"
                  className="w-8 h-8 flex items-center justify-center text-[#c9c1b0] hover:text-[#f5f0e4] hover:bg-white/[0.06] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={fitCamera}
                  title="Fit battlefield"
                  aria-label="Fit battlefield"
                  className="w-8 h-8 flex items-center justify-center border-l border-white/[0.08] text-[#c9c1b0] hover:text-[#f5f0e4] hover:bg-white/[0.06] cursor-pointer"
                >
                  <Maximize className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Transient confirmation toast */}
            {toast && (
              <div
                role="status"
                className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded bg-[#0e1014]/92 border border-[#c8a65e]/45 text-xs text-[#f4efe3] shadow-lg"
              >
                {toast}
              </div>
            )}
          </main>

          {!cinema && mode !== 'chronicle' && (
            <InspectorDrawer
              scene={scene}
              selection={selection}
              onClearSelection={() => setSelection(null)}
              onUpdateUnit={updateUnit}
              onUpdateArrow={updateArrow}
              onUpdateFlag={updateFlag}
              onUpdatePortrait={updatePortrait}
              onUpdateLabel={updateLabel}
              onFireSelected={fireSelected}
              onDuplicateSelected={duplicateSelected}
              onDeleteSelected={deleteSelected}
              onStartMarchOrder={() => {
                setActiveTool('order');
                setDrawerOpen(true);
              }}
              onAttachPortraitAbove={(u) => {
                const match =
                  PORTRAIT_PRESETS.find((p) => p.faction === u.faction) ??
                  PORTRAIT_PRESETS[0];
                const np: BattlePortrait = {
                  id: uid('pt'),
                  presetId: match.id,
                  name: u.name,
                  title: u.corps,
                  faction: u.faction,
                  imageUrl: match.imageUrl,
                  x: u.x,
                  y: u.y - 95,
                  scale: 0.72,
                  frameStyle: 'epic',
                  visible: true,
                };
                commitScene((prev) => ({
                  ...prev,
                  portraits: [...prev.portraits, np],
                }));
                setSelection({ kind: 'portrait', ids: [np.id] });
                battleAudio.playPlace();
              }}
            />
          )}
        </div>
      )}

      {mode !== 'oob' && (
        <BottomBar
          mode={mode}
          cinema={cinema}
          simRunning={simRunning}
          simSpeed={simSpeed}
          autoAdvance={autoAdvance}
          units={scene.units}
          onToggleSim={() => {
            if (!simRunning && !simSnapshotRef.current) {
              simSnapshotRef.current = cloneScene(sceneRef.current);
            }
            setSimRunning((r) => !r);
          }}
          onResetSim={() => {
            setSimRunning(false);
            simUnitsRef.current = null;
            effectsRef.current?.clearTransient();
            if (simSnapshotRef.current) {
              setScene(cloneScene(simSnapshotRef.current));
              notify('Battle reset');
            } else {
              handleResetWaterloo();
            }
          }}
          onSpeedChange={setSimSpeed}
          onToggleAutoAdvance={() => setAutoAdvance((a) => !a)}
          keyframes={scene.keyframes}
          timelinePos={timelinePos}
          activeKeyframeIndex={activeKeyframeIndex}
          chroniclePlaying={chroniclePlaying}
          onToggleChronicle={() => {
            if (timelinePos >= scene.keyframes.length - 1) {
              timelinePosRef.current = 0;
              setTimelinePos(0);
              lastBurstIdxRef.current = -1;
            }
            setChroniclePlaying((p) => !p);
          }}
          onSeekTimeline={(pos) => {
            timelinePosRef.current = pos;
            setTimelinePos(pos);
            const idx = Math.floor(pos);
            lastBurstIdxRef.current = idx;
          }}
          onAddKeyframe={handleAddKeyframe}
          onUpdateKeyframeCaption={(idx, caption) => {
            setScene((prev) => ({
              ...prev,
              keyframes: prev.keyframes.map((kf, i) =>
                i === idx ? { ...kf, caption } : kf
              ),
            }));
          }}
          onDeleteKeyframe={(idx) => {
            commitScene((prev) => ({
              ...prev,
              keyframes: prev.keyframes.filter((_, i) => i !== idx),
            }));
            const next = Math.max(0, Math.min(idx - 1, scene.keyframes.length - 2));
            timelinePosRef.current = next;
            setTimelinePos(next);
          }}
          onResetChronicle={() => {
            setChroniclePlaying(false);
            timelinePosRef.current = 0;
            setTimelinePos(0);
            lastBurstIdxRef.current = -1;
            effectsRef.current?.clearTransient();
          }}
        />
      )}

      <ExportModal
        open={exportOpen}
        mapPreset={scene.mapPreset}
        hasCustomMap={Boolean(scene.customMapUrl)}
        title={scene.title}
        subtitle={scene.subtitle}
        onClose={() => setExportOpen(false)}
        onTitleChange={(title, subtitle) =>
          setScene((prev) => ({ ...prev, title, subtitle }))
        }
        onExportPng={handleExportPng}
        onSaveJson={handleSaveJson}
        onLoadJson={handleLoadJson}
        onUploadCustomMap={(dataUrl) => {
          commitScene((prev) => ({ ...prev, customMapUrl: dataUrl }));
          notify('Background map loaded');
        }}
        onClearCustomMap={() => {
          commitScene((prev) => ({ ...prev, customMapUrl: null }));
        }}
        onSwitchPreset={handleSwitchPreset}
        onResetWaterloo={handleResetWaterloo}
      />

      {showTitle && (
        <TitleOverlay
          onStartMapping={() => {
            setShowTitle(false);
            battleAudio.playPlace();
          }}
          onWatchReplay={() => {
            setShowTitle(false);
            handleModeChange('chronicle');
            timelinePosRef.current = 0;
            setTimelinePos(0);
            lastBurstIdxRef.current = -1;
            setChroniclePlaying(true);
            triggerKeyframeBursts(scene.keyframes[0]);
          }}
        />
      )}
    </div>
  );
}

export default App;
