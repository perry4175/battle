import { Crosshair, Layers, Maximize, Minimize2, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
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
import { EscapeMenu } from './components/EscapeMenu';
import { ExportModal } from './components/ExportModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { MainMenu } from './components/MainMenu';
import { MapSelectScreen } from './components/MapSelectScreen';
import { OrderOfBattleView } from './components/OrderOfBattleView';
import { RecordModal } from './components/RecordModal';
import { SettingsModal } from './components/SettingsModal';
import { ToolDrawer } from './components/ToolDrawer';
import { ToolRail } from './components/ToolRail';
import { TopBar } from './components/TopBar';
import { FACTIONS, getDefaultStrength, PORTRAIT_PRESETS } from './data/factions';
import {
  createLignyChronicleScenario,
  createLignyScenario,
} from './data/ligny';
import {
  createQuatreBrasChronicleScenario,
  createQuatreBrasScenario,
} from './data/quatreBras';
import {
  createBlankScenario,
  createWaterlooChronicleScenario,
  createWaterlooScenario,
} from './data/waterloo';
import { battleAudio } from './engine/audio';
import { EffectsEngine } from './engine/effects';
import {
  fireUnitWeapons,
  getUnitDimensions,
  hitTestScene,
  renderBattleCanvas,
  screenToWorld,
  type HitResult,
  type RenderOverlayState,
} from './engine/renderer';
import {
  computeChronicleDecalsUpTo,
  resolveKeyframeSnapshots,
  sampleChronicleCamera,
  sampleChronicleScene,
  stepChronicleEffects,
  stepCombatSimulation,
  type UnitFireTimer,
} from './engine/simulation';
import { buildTerrainCache, type TerrainCache } from './engine/terrain';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type AppMode,
  type AppSettings,
  type BattleArrow,
  type BattleFlag,
  type BattleLabel,
  type BattlePortrait,
  type BattleScenarioId,
  type BattleScene,
  type BattleUnit,
  type CameraState,
  type GroundDecal,
  type Keyframe,
  type MapLayers,
  type MapPresetId,
  type PlacementConfig,
  type RecordingSettings,
  type ScreenView,
  type Selection,
  type ToolId,
} from './types/battle';

const STORAGE_KEY = 'battle-atlas-scene-v9';
const CHRONICLE_STORAGE_KEY = 'battle-atlas-chronicle-v8';
const SETTINGS_KEY = 'battle-atlas-settings-v1';
const START_BATTLE_MINUTES = 11 * 60 + 30;

function getScenarioStartMinutes(preset: MapPresetId): number {
  if (preset === 'quatre_bras') return 14 * 60;
  if (preset === 'ligny') return 14 * 60 + 30;
  return START_BATTLE_MINUTES;
}

function getScenarioLabel(preset: MapPresetId): string {
  if (preset === 'quatre_bras') return 'Quatre Bras 1815';
  if (preset === 'ligny') return 'Ligny 1815';
  if (preset === 'plains') return 'Open Plains';
  if (preset === 'briefing') return 'Dark Board';
  return 'Waterloo 1815';
}

function buildScenarioById(id: BattleScenarioId): BattleScene {
  if (id === 'quatre_bras') return createQuatreBrasScenario();
  if (id === 'ligny') return createLignyScenario();
  return createWaterlooScenario();
}

function buildChronicleById(id: BattleScenarioId): BattleScene {
  if (id === 'quatre_bras') return createQuatreBrasChronicleScenario();
  if (id === 'ligny') return createLignyChronicleScenario();
  return createWaterlooChronicleScenario();
}

function formatBattleClock(totalMinutes: number): string {
  const safe = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(safe / 60) % 24;
  const mins = safe % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function parseTimeLabelToMinutes(label: string): number {
  const match = label.match(/(\d{1,2}):(\d{2})/);
  if (!match) return START_BATTLE_MINUTES;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return START_BATTLE_MINUTES;
  return h * 60 + m;
}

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
        const jeromePreset = PORTRAIT_PRESETS.find((p) => p.id === 'jerome');
        if (jeromePreset && Array.isArray(parsed.portraits)) {
          parsed.portraits = parsed.portraits.map((p) =>
            p.presetId === 'jerome' ? { ...p, imageUrl: jeromePreset.imageUrl } : p
          );
        }
        return parsed;
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return createWaterlooScenario();
}

function loadInitialChronicleScene(): BattleScene {
  try {
    const raw = localStorage.getItem(CHRONICLE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BattleScene;
      if (
        parsed &&
        Array.isArray(parsed.units) &&
        Array.isArray(parsed.keyframes) &&
        parsed.keyframes.length >= 2 &&
        parsed.mapPreset
      ) {
        const jeromePreset = PORTRAIT_PRESETS.find((p) => p.id === 'jerome');
        if (Array.isArray(parsed.portraits)) {
          parsed.portraits = parsed.portraits
            .filter((p) => !(parsed.mapPreset === 'waterloo' && p.id === 'pt-brunswick'))
            .map((p) =>
              jeromePreset && p.presetId === 'jerome'
                ? { ...p, imageUrl: jeromePreset.imageUrl }
                : p
            );
        }
        return parsed;
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return createWaterlooChronicleScenario();
}

const DEFAULT_SETTINGS: AppSettings = {
  muted: false,
  volume: 0.8,
  defaultSpeed: 1,
  showContours: true,
  showLabels: true,
  showRain: false,
  showSmoke: true,
  showVignette: true,
  shootingDamage: true,
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
    }
  } catch {
    // Ignore settings parse error
  }
  return DEFAULT_SETTINGS;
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
  scale: 'brigade',
  guns: 6,
  unitName: '',
  corps: 'II Corps (Reille)',
  division: '6th Division (Jérôme)',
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

function syncAttachedPortraits(
  units: BattleUnit[],
  portraits: BattlePortrait[]
): BattlePortrait[] {
  let hasAttached = false;
  for (let i = 0; i < portraits.length; i++) {
    if (portraits[i].attachedUnitId) {
      hasAttached = true;
      break;
    }
  }
  if (!hasAttached) return portraits;

  const byId = new Map<string, BattleUnit>();
  for (const u of units) byId.set(u.id, u);

  return portraits.map((p) => {
    if (!p.attachedUnitId) return p;
    const u = byId.get(p.attachedUnitId);
    if (!u) return p;
    return {
      ...p,
      x: u.x + (p.offsetX ?? 0),
      y: u.y + (p.offsetY ?? -74),
      visible: p.visible !== false && u.visible !== false,
    };
  });
}

function hitTestUnitAt(wx: number, wy: number, units: BattleUnit[]): BattleUnit | null {
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    const fade = u.fadeOpacity ?? (u.strength <= 0 ? 0 : 1);
    if (u.visible === false || fade <= 0.08) continue;
    const { w, h } = getUnitDimensions(u);
    const dx = wx - u.x;
    const dy = wy - u.y;
    const c = Math.cos(-(u.angle + Math.PI / 2));
    const s = Math.sin(-(u.angle + Math.PI / 2));
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    if (Math.abs(lx) <= w / 2 + 8 && Math.abs(ly) <= h / 2 + 8) {
      return u;
    }
  }
  return null;
}

function pickVideoMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'video/webm';
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return 'video/webm';
}

type DragState =
  | { kind: 'pan'; startSx: number; startSy: number; camX: number; camY: number }
  | { kind: 'rightCandidate'; startSx: number; startSy: number; startWx: number; startWy: number; camX: number; camY: number }
  | { kind: 'rightOrient'; startWx: number; startWy: number; inPlace: boolean; preserveFormation: boolean; selIds: string[] }
  | { kind: 'rotate'; unitId: string }
  | { kind: 'arrowHandle'; arrowId: string; handle: 'start' | 'ctrl' | 'end' }
  | { kind: 'move'; selection: Selection; lastWx: number; lastWy: number; moved: boolean; startSnapshot: BattleScene }
  | { kind: 'marquee'; startWx: number; startWy: number }
  | { kind: 'placeUnit'; startWx: number; startWy: number }
  | { kind: 'drawArrow'; startWx: number; startWy: number }
  | { kind: 'effectDrag'; startWx: number; startWy: number; lastPaintWx: number; lastPaintWy: number }
  | null;

export function App() {
  const [screen, setScreen] = useState<ScreenView>('menu');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [escapeOpen, setEscapeOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => loadInitialSettings());
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;

  const [mode, setMode] = useState<AppMode>('simulate');
  const [cinema, setCinema] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [scene, setScene] = useState<BattleScene>(() => loadInitialScene());
  const sceneRef = useRef<BattleScene>(scene);
  sceneRef.current = scene;

  // Completely independent Chronicle state (never carried over from Simulate edits/combat)
  const [chronicleScene, setChronicleScene] = useState<BattleScene>(() =>
    loadInitialChronicleScene()
  );
  const chronicleSceneRef = useRef<BattleScene>(chronicleScene);
  chronicleSceneRef.current = chronicleScene;

  const [pickingBrigadeForPortraitId, setPickingBrigadeForPortraitId] = useState<string | null>(
    null
  );
  const pickingBrigadeForPortraitIdRef = useRef<string | null>(null);
  pickingBrigadeForPortraitIdRef.current = pickingBrigadeForPortraitId;

  const [history, setHistory] = useState<{ past: BattleScene[]; future: BattleScene[] }>({
    past: [],
    future: [],
  });

  const [layers, setLayers] = useState<MapLayers>(() => ({
    ...DEFAULT_LAYERS,
    contours: settings.showContours,
    labels: settings.showLabels,
    rain: settings.showRain,
    smoke: settings.showSmoke,
    vignette: settings.showVignette,
  }));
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

  // Running / Pause state (Simulate starts automatically paused; Space toggles) & Battle Clock (11:30)
  const [simRunning, setSimRunning] = useState(false);
  const simRunningRef = useRef(simRunning);
  simRunningRef.current = simRunning;
  const [simSpeed, setSimSpeed] = useState(settings.defaultSpeed);
  const simSpeedRef = useRef(simSpeed);
  simSpeedRef.current = simSpeed;
  const simSnapshotRef = useRef<BattleScene | null>(null);
  const battleMinutesRef = useRef<number>(START_BATTLE_MINUTES);
  const simAnimTimeRef = useRef<number>(0);

  // Chronicle timeline & Director Cam state
  const [timelinePos, setTimelinePos] = useState(0);
  const timelinePosRef = useRef(timelinePos);
  timelinePosRef.current = timelinePos;
  const [chroniclePlaying, setChroniclePlaying] = useState(false);
  const chroniclePlayingRef = useRef(chroniclePlaying);
  chroniclePlayingRef.current = chroniclePlaying;
  const [directorCam, setDirectorCam] = useState(true);
  const directorCamRef = useRef(directorCam);
  directorCamRef.current = directorCam;
  const lastBurstIdxRef = useRef<number>(-1);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const escapeOpenRef = useRef(escapeOpen);
  escapeOpenRef.current = escapeOpen;

  // Camera state (centered on 4000x2500 world)
  const cameraRef = useRef<CameraState>({ x: 2000, y: 1280, zoom: 0.44 });
  const [zoomPct, setZoomPct] = useState(44);

  // Video recording states & customization
  const [recSettings, setRecSettings] = useState<RecordingSettings>({
    quality: 'high',
    resolution: 'native',
    fps: 30,
    showClock: true,
  });
  const recSettingsRef = useRef(recSettings);
  recSettingsRef.current = recSettings;
  const [liveRecording, setLiveRecording] = useState(false);
  const liveRecordingRef = useRef(false);
  liveRecordingRef.current = liveRecording;
  const liveRecorderRef = useRef<MediaRecorder | null>(null);
  const liveChunksRef = useRef<Blob[]>([]);
  const recordCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [chronicleExportProgress, setChronicleExportProgress] = useState<number | null>(null);
  const chronicleExportAbortRef = useRef(false);

  // Queued effects while paused & double-right-click tracking
  const queuedEffectActionsRef = useRef<Array<() => void>>([]);
  const lastRightClickRef = useRef<{ time: number; targetId: string | null }>({
    time: 0,
    targetId: null,
  });

  // Canvas & engines (Chronicle has its own isolated EffectsEngine, TerrainCache, and fire/decal state)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const effectsRef = useRef<EffectsEngine | null>(null);
  const chronicleEffectsRef = useRef<EffectsEngine | null>(null);
  if (!effectsRef.current && typeof document !== 'undefined') {
    effectsRef.current = new EffectsEngine();
  }
  if (!chronicleEffectsRef.current && typeof document !== 'undefined') {
    chronicleEffectsRef.current = new EffectsEngine();
  }
  const terrainRef = useRef<TerrainCache | null>(null);
  const chronicleTerrainRef = useRef<TerrainCache | null>(null);
  const fireTimersRef = useRef<Map<string, UnitFireTimer>>(new Map());
  const chronicleFireTimersRef = useRef<Map<string, UnitFireTimer>>(new Map());
  const chronicleDecalCountRef = useRef<number>(-1);
  const chronicleFiredBurstsRef = useRef<Set<string>>(new Set());
  const chronicleDamageRef = useRef<Map<string, { dmg: number; morale: number }>>(new Map());
  const dragRef = useRef<DragState>(null);
  const hoverWorldRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartWorldRef = useRef<{ x: number; y: number } | null>(null);
  const marqueeRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const rightOrientPreviewRef = useRef<RenderOverlayState['rightOrientPreview']>(null);
  const toastTimerRef = useRef<number | null>(null);
  const simUnitsRef = useRef<BattleUnit[] | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Sync audio & settings persistence + early audio unlock on first user interaction
  useEffect(() => {
    battleAudio.setMuted(settings.muted);
    battleAudio.setVolume(settings.volume);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore settings save error
    }
  }, [settings]);

  useEffect(() => {
    const unlockOnce = () => {
      battleAudio.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if ('showContours' in patch) setLayers((l) => ({ ...l, contours: next.showContours }));
      if ('showLabels' in patch) setLayers((l) => ({ ...l, labels: next.showLabels }));
      if ('showRain' in patch) setLayers((l) => ({ ...l, rain: next.showRain }));
      if ('showSmoke' in patch) setLayers((l) => ({ ...l, smoke: next.showSmoke }));
      if ('showVignette' in patch) setLayers((l) => ({ ...l, vignette: next.showVignette }));
      if ('defaultSpeed' in patch) setSimSpeed(next.defaultSpeed);
      return next;
    });
  }, []);

  // Build / rebuild terrain caches when presets change
  useEffect(() => {
    terrainRef.current = buildTerrainCache(scene.mapPreset);
  }, [scene.mapPreset]);

  useEffect(() => {
    chronicleTerrainRef.current = buildTerrainCache(chronicleScene.mapPreset);
  }, [chronicleScene.mapPreset]);

  // Sync Simulate decal canvas when scene.decals changes
  useEffect(() => {
    effectsRef.current?.rebuildDecals(scene.decals);
  }, [scene.decals]);

  const chronicleSnapshots = useMemo(
    () => resolveKeyframeSnapshots(chronicleScene.units, chronicleScene.keyframes),
    [chronicleScene.units, chronicleScene.keyframes]
  );
  const chronicleSnapshotsRef = useRef(chronicleSnapshots);
  chronicleSnapshotsRef.current = chronicleSnapshots;

  // Debounced autosave to localStorage (Simulate & Chronicle stored independently)
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(scene));
      } catch {
        // Ignore quota errors
      }
    }, 650);
    return () => window.clearTimeout(id);
  }, [scene]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(CHRONICLE_STORAGE_KEY, JSON.stringify(chronicleScene));
      } catch {
        // Ignore quota errors
      }
    }, 650);
    return () => window.clearTimeout(id);
  }, [chronicleScene]);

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
      simUnitsRef.current = null;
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
      simUnitsRef.current = null;
      setSelection(null);
      return { past: [...h.past.slice(-34), current], future: h.future.slice(1) };
    });
  }, []);

  const fitCamera = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fitZoom = Math.min(rect.width / (WORLD_WIDTH * 0.88), rect.height / (WORLD_HEIGHT * 0.86));
    const z = Math.max(0.22, Math.min(1.0, fitZoom));
    cameraRef.current = { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.51, zoom: z };
    setZoomPct(Math.round(z * 100));
  }, []);

  useEffect(() => {
    if (screen === 'game') {
      const id = window.requestAnimationFrame(() => fitCamera());
      return () => window.cancelAnimationFrame(id);
    }
  }, [fitCamera, screen]);

  const setZoomClamped = useCallback((nextZoom: number, pivotSx?: number, pivotSy?: number) => {
    const el = wrapRef.current;
    const cam = cameraRef.current;
    const clamped = Math.max(0.22, Math.min(2.4, nextZoom));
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

  const fireBurstItem = useCallback(
    (
      b: NonNullable<Keyframe['bursts']>[number],
      engine: EffectsEngine,
      allowSound: boolean
    ) => {
      if (b.kind === 'cannon') {
        const ang =
          b.x2 !== undefined && b.y2 !== undefined
            ? Math.atan2(b.y2 - b.y1, b.x2 - b.x1)
            : -Math.PI / 2;
        engine.spawnCannonFire(b.x1, b.y1, ang, b.x2, b.y2, 1.15, (ix, iy) => {
          engine.spawnBloodBurst(ix, iy, 1.05, ang);
        });
        if (allowSound) battleAudio.playCannon(0.8);
      } else if (b.kind === 'canister') {
        const ang =
          b.x2 !== undefined && b.y2 !== undefined
            ? Math.atan2(b.y2 - b.y1, b.x2 - b.x1)
            : -Math.PI / 2;
        engine.spawnCanisterShot(b.x1, b.y1, ang, 1.18, b.x2, b.y2, (ix, iy) => {
          engine.spawnBloodBurst(ix, iy, 1.65, ang);
          engine.spawnImpact(ix, iy, 0.8);
        });
        if (allowSound) battleAudio.playCannon(0.95);
      } else if (b.kind === 'volley') {
        const x2 = b.x2 ?? b.x1 + 55;
        const y2 = b.y2 ?? b.y1;
        const lineAng = Math.atan2(y2 - b.y1, x2 - b.x1);
        const fireAng = lineAng - Math.PI / 2;
        engine.spawnMusketVolley(b.x1, b.y1, x2, y2, fireAng, 1.2);
        const mx = (b.x1 + x2) / 2 + Math.cos(fireAng) * 58;
        const my = (b.y1 + y2) / 2 + Math.sin(fireAng) * 58;
        engine.spawnBloodBurst(mx, my, 0.85, fireAng);
        if (allowSound) battleAudio.playMusketVolley(8);
      } else if (b.kind === 'bayonet') {
        const ang =
          b.x2 !== undefined && b.y2 !== undefined
            ? Math.atan2(b.y2 - b.y1, b.x2 - b.x1)
            : -Math.PI / 2;
        const bx = b.x2 ?? b.x1;
        const by = b.y2 ?? b.y1;
        engine.spawnImpact(bx, by, 0.9);
        engine.spawnDust(bx, by, 22);
        engine.spawnBloodBurst(bx, by, 1.55, ang);
        if (allowSound) {
          battleAudio.playMusketVolley(5);
          battleAudio.playImpact();
        }
      } else if (b.kind === 'charge') {
        const ang =
          b.x2 !== undefined && b.y2 !== undefined
            ? Math.atan2(b.y2 - b.y1, b.x2 - b.x1)
            : undefined;
        engine.spawnImpact(b.x1, b.y1, 1.05);
        engine.spawnDust(b.x1, b.y1, 24);
        engine.spawnBloodBurst(b.x1, b.y1, 1.45, ang);
        if (allowSound) {
          battleAudio.playHooves(0.95);
          battleAudio.playImpact();
        }
      } else if (b.kind === 'blood') {
        const ang =
          b.x2 !== undefined && b.y2 !== undefined
            ? Math.atan2(b.y2 - b.y1, b.x2 - b.x1)
            : undefined;
        engine.spawnBloodBurst(b.x1, b.y1, 1.45, ang);
      }
    },
    []
  );

  // Main 60fps animation & simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;
    const pendingDecals: GroundDecal[] = [];

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const curScreen = screenRef.current;
      const curMode = modeRef.current;
      const curScene = sceneRef.current;
      const curChronScene = chronicleSceneRef.current;
      const simEffects = effectsRef.current;
      const chronEffects = chronicleEffectsRef.current;
      const simTerrain = terrainRef.current;
      const chronTerrain = chronicleTerrainRef.current ?? simTerrain;
      const isPausedMenu = escapeOpenRef.current;
      const isRecording = liveRecordingRef.current;
      const recCfg = recSettingsRef.current;

      if (curScreen === 'game' && curMode !== 'oob' && simEffects && chronEffects && simTerrain && chronTerrain) {
        let renderScene = curScene;
        let activeEffects = simEffects;
        let activeTerrain = simTerrain;
        let isActiveTime = false;

        if (curMode === 'chronicle') {
          activeEffects = chronEffects;
          activeTerrain = chronTerrain;
          isActiveTime = !isPausedMenu && chroniclePlayingRef.current;
          if (isActiveTime) {
            simAnimTimeRef.current += rawDt;
          }
          const kfs = curChronScene.keyframes;
          if (isActiveTime && kfs.length > 1) {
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
            curChronScene,
            chronicleSnapshotsRef.current,
            timelinePosRef.current
          );
          const dmgMap = chronicleDamageRef.current;
          const damagedUnits =
            dmgMap.size > 0
              ? sampled.scene.units.map((u) => {
                  const rec = dmgMap.get(u.id);
                  if (!rec || u.strength <= 0) return u;
                  const nextStr = Math.max(Math.round(u.maxStrength * 0.25), u.strength - Math.round(rec.dmg));
                  const nextMorale = Math.max(22, (u.morale ?? 90) - rec.morale);
                  return { ...u, strength: Math.min(u.strength, nextStr), morale: nextMorale };
                })
              : sampled.scene.units;
          renderScene = {
            ...sampled.scene,
            units: damagedUnits,
            portraits: syncAttachedPortraits(damagedUnits, sampled.scene.portraits),
          };

          // Keep progressive blood/crater decals synchronized with timeline position
          const decalsNow = computeChronicleDecalsUpTo(curChronScene, timelinePosRef.current);
          if (chronicleDecalCountRef.current < 0 || decalsNow.length < chronicleDecalCountRef.current) {
            chronEffects.rebuildDecals(decalsNow);
            if (decalsNow.length < chronicleDecalCountRef.current) {
              chronicleFiredBurstsRef.current.clear();
              chronicleDamageRef.current.clear();
            }
            chronicleDecalCountRef.current = decalsNow.length;
          } else if (decalsNow.length > chronicleDecalCountRef.current) {
            for (let i = chronicleDecalCountRef.current; i < decalsNow.length; i++) {
              chronEffects.stampDecalToCanvas(decalsNow[i]);
            }
            chronicleDecalCountRef.current = decalsNow.length;
          }

          // Trigger scripted bursts at their timed progress within each phase
          if (chroniclePlayingRef.current && !isPausedMenu && kfs.length > 0) {
            const idxA = Math.min(kfs.length - 1, Math.floor(timelinePosRef.current));
            const rawT = timelinePosRef.current - Math.floor(timelinePosRef.current);
            const curKf = kfs[idxA];
            if (curKf?.bursts) {
              for (let bIdx = 0; bIdx < curKf.bursts.length; bIdx++) {
                const b = curKf.bursts[bIdx];
                const bKey = `${idxA}-${bIdx}`;
                const triggerAt = b.atT ?? 0.08;
                if (!chronicleFiredBurstsRef.current.has(bKey) && (rawT >= triggerAt || idxA === kfs.length - 1)) {
                  chronicleFiredBurstsRef.current.add(bKey);
                  fireBurstItem(b, chronEffects, true);
                }
              }
            }
            if (sampled.activeIndex !== lastBurstIdxRef.current) {
              lastBurstIdxRef.current = sampled.activeIndex;
            }
          }

          if (isActiveTime) {
            stepChronicleEffects(
              renderScene.units,
              rawDt * simSpeedRef.current,
              chronEffects,
              true,
              chronicleFireTimersRef.current,
              curChronScene.mapPreset,
              (d) => chronEffects.stampDecalToCanvas(d),
              (targetId, amount, moraleHit) => {
                const prev = chronicleDamageRef.current.get(targetId) ?? { dmg: 0, morale: 0 };
                chronicleDamageRef.current.set(targetId, {
                  dmg: Math.min(1800, prev.dmg + amount),
                  morale: Math.min(40, prev.morale + moraleHit),
                });
              }
            );
          }

          // Documentary Director Cam smoothly tracks Chronicle keyframe camera positions
          if (directorCamRef.current && isActiveTime) {
            const targetCam = sampleChronicleCamera(
              curChronScene.keyframes,
              timelinePosRef.current
            );
            if (targetCam) {
              const blend = Math.min(1, rawDt * 4.5);
              cameraRef.current.x += (targetCam.x - cameraRef.current.x) * blend;
              cameraRef.current.y += (targetCam.y - cameraRef.current.y) * blend;
              cameraRef.current.zoom += (targetCam.zoom - cameraRef.current.zoom) * blend;
              const nextPct = Math.round(cameraRef.current.zoom * 100);
              setZoomPct((prev) => (Math.abs(prev - nextPct) >= 2 ? nextPct : prev));
            }
          }
        } else {
          // Simulate mode: ZERO movement/turning/firing/effects while paused; unpausing executes everything!
          isActiveTime = !isPausedMenu && simRunningRef.current;
          if (!simUnitsRef.current || simUnitsRef.current.length !== curScene.units.length) {
            simUnitsRef.current = curScene.units.map((u) => ({ ...u }));
          }

          if (isActiveTime) {
            simAnimTimeRef.current += rawDt;

            // Flush any cannon/volley effects queued while paused
            if (queuedEffectActionsRef.current.length > 0) {
              const queued = queuedEffectActionsRef.current.splice(0);
              for (const fn of queued) fn();
            }

            // Advance battle clock (3 battle minutes per real second at 1x)
            battleMinutesRef.current += rawDt * simSpeedRef.current * 3.0;

            stepCombatSimulation(
              simUnitsRef.current,
              rawDt * simSpeedRef.current,
              curScene.mapPreset,
              simEffects,
              true,
              (d) => {
                simEffects.stampDecalToCanvas(d);
                pendingDecals.push(d);
              },
              battleMinutesRef.current,
              settingsRef.current.shootingDamage
            );
          }

          const syncedPortraits = syncAttachedPortraits(simUnitsRef.current, curScene.portraits);
          renderScene = {
            ...curScene,
            units: simUnitsRef.current,
            portraits: syncedPortraits,
          };

          hudAccum += rawDt;
          if (hudAccum > 0.2 && isActiveTime) {
            hudAccum = 0;
            const syncedUnits = simUnitsRef.current.map((u) => ({ ...u }));
            const batch = pendingDecals.splice(0);
            setScene((prev) => ({
              ...prev,
              units: syncedUnits,
              portraits: syncAttachedPortraits(syncedUnits, prev.portraits),
              decals: batch.length > 0 ? [...prev.decals.slice(-4000), ...batch] : prev.decals,
            }));
          }
        }

        if (isActiveTime) {
          activeEffects.step(rawDt * simSpeedRef.current, renderScene.burnSites, layersRef.current.smoke);
        }

        const showClockOnScreen =
          curMode === 'simulate' ||
          (isRecording && recCfg.showClock);
        const clockMinutes =
          curMode === 'chronicle'
            ? parseTimeLabelToMinutes(
                curChronScene.keyframes[
                  Math.min(curChronScene.keyframes.length - 1, Math.floor(timelinePosRef.current))
                ]?.timeLabel ?? '11:30'
              )
            : battleMinutesRef.current;
        const battleClockOverlay = showClockOnScreen
          ? {
              minutes: clockMinutes,
              timeText: formatBattleClock(clockMinutes),
              subLabel: renderScene.subtitle,
              paused:
                !isRecording &&
                (curMode === 'chronicle' ? !chroniclePlayingRef.current : !simRunningRef.current),
            }
          : null;

        const overlayState: RenderOverlayState = {
          activeTool: activeToolRef.current,
          placement: placementRef.current,
          hoverWorld: isRecording ? null : hoverWorldRef.current,
          dragStartWorld: isRecording ? null : dragStartWorldRef.current,
          marquee: isRecording ? null : marqueeRef.current,
          selection: isRecording ? null : selectionRef.current,
          hideGizmos: curMode === 'chronicle' || cinema || isRecording,
          rightOrientPreview: isRecording ? null : rightOrientPreviewRef.current,
          battleClock: battleClockOverlay,
        };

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
              activeTerrain,
              activeEffects,
              cameraRef.current,
              layersRef.current,
              simAnimTimeRef.current,
              overlayState
            );
            ctx.restore();
          }

          // Mirror clean custom-resolution frames when recording in 720p or 1080p
          if (isRecording && recordCanvasRef.current) {
            const recCanvas = recordCanvasRef.current;
            const rCtx = recCanvas.getContext('2d');
            if (rCtx) {
              const scaleFactor = recCanvas.width / Math.max(1, rect.width);
              renderBattleCanvas(
                rCtx,
                recCanvas.width,
                recCanvas.height,
                renderScene,
                activeTerrain,
                activeEffects,
                {
                  x: cameraRef.current.x,
                  y: cameraRef.current.y,
                  zoom: cameraRef.current.zoom * scaleFactor,
                },
                layersRef.current,
                simAnimTimeRef.current,
                overlayState
              );
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [cinema, fireBurstItem]);

  // Mode transition cleanup (Simulate and Chronicle stay completely isolated)
  const handleModeChange = useCallback(
    (next: AppMode) => {
      setPickingBrigadeForPortraitId(null);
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
        chronicleDecalCountRef.current = -1;
        if (directorCamRef.current) {
          const targetCam = sampleChronicleCamera(
            chronicleSceneRef.current.keyframes,
            timelinePosRef.current
          );
          if (targetCam) {
            cameraRef.current = { ...targetCam };
            setZoomPct(Math.round(targetCam.zoom * 100));
          }
        }
      }
      setMode(next);
    },
    [mode]
  );

  // Selection CRUD helpers
  const updateUnit = useCallback((id: string, patch: Partial<BattleUnit>) => {
    setScene((prev) => {
      const nextUnits = prev.units.map((u) => (u.id === id ? { ...u, ...patch } : u));
      return {
        ...prev,
        units: nextUnits,
        portraits: syncAttachedPortraits(nextUnits, prev.portraits),
      };
    });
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
    setScene((prev) => {
      const updated = prev.portraits.map((p) => (p.id === id ? { ...p, ...patch } : p));
      return {
        ...prev,
        portraits: syncAttachedPortraits(prev.units, updated),
      };
    });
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
      if (sel.kind === 'unit') {
        return {
          ...prev,
          units: prev.units.filter((u) => !idSet.has(u.id)),
          portraits: prev.portraits.map((p) =>
            p.attachedUnitId && idSet.has(p.attachedUnitId)
              ? { ...p, attachedUnitId: null }
              : p
          ),
        };
      }
      if (sel.kind === 'arrow') return { ...prev, arrows: prev.arrows.filter((a) => !idSet.has(a.id)) };
      if (sel.kind === 'flag') return { ...prev, flags: prev.flags.filter((f) => !idSet.has(f.id)) };
      if (sel.kind === 'portrait') return { ...prev, portraits: prev.portraits.filter((p) => !idSet.has(p.id)) };
      return { ...prev, labels: prev.labels.filter((l) => !idSet.has(l.id)) };
    });
    simUnitsRef.current = null;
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
            return {
              ...u,
              id: nid,
              x: u.x + 42,
              y: u.y + 32,
              targetX: null,
              targetY: null,
              targetUnitId: null,
            };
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
            return {
              ...p,
              id: nid,
              x: p.x + 48,
              y: p.y + 32,
              attachedUnitId: null,
              anchorX: null,
              anchorY: null,
            };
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
    simUnitsRef.current = null;
    if (newIds.length > 0) setSelection({ kind: sel.kind, ids: newIds });
  }, [commitScene]);

  const fireSelected = useCallback(() => {
    const sel = selectionRef.current;
    const effects = effectsRef.current;
    if (!sel || sel.kind !== 'unit' || !effects) return;
    const idSet = new Set(sel.ids);

    // If paused, queue salvo to trigger automatically when unpaused!
    if (!simRunningRef.current && modeRef.current !== 'chronicle') {
      setScene((prev) => ({
        ...prev,
        units: prev.units.map((u) =>
          idSet.has(u.id) ? { ...u, queuedSingleFire: true } : u
        ),
      }));
      if (simUnitsRef.current) {
        simUnitsRef.current = simUnitsRef.current.map((u) =>
          idSet.has(u.id) ? { ...u, queuedSingleFire: true } : u
        );
      }
      notify('Salvo queued — unpause (Space) to fire');
      return;
    }

    const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
    const byId = new Map(activeUnits.map((u) => [u.id, u]));
    let firedCannon = false;
    let firedVolley = false;
    for (const u of activeUnits) {
      if (!idSet.has(u.id)) continue;
      fireTimersRef.current.set(u.id, { cooldown: 1.5, flash: 0.9 });
      const tgt = u.targetUnitId ? byId.get(u.targetUnitId) : undefined;
      fireUnitWeapons(
        u,
        effects,
        tgt ? { x: tgt.x, y: tgt.y } : undefined,
        (ix, iy) => {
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
          setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-4000), d] }));
        }
      );
      if (u.type === 'artillery') firedCannon = true;
      else firedVolley = true;
    }
    if (firedCannon) battleAudio.playCannon(1.0);
    if (firedVolley) battleAudio.playMusketVolley(8);
  }, [notify]);

  const toggleContinuousFireSelected = useCallback(() => {
    const sel = selectionRef.current;
    if (!sel || sel.kind !== 'unit' || sel.ids.length === 0) return;
    const idSet = new Set(sel.ids);
    const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
    const first = activeUnits.find((u) => idSet.has(u.id));
    const nextFiring = !(first?.firing ?? false);
    setScene((prev) => ({
      ...prev,
      units: prev.units.map((u) =>
        idSet.has(u.id) ? { ...u, firing: nextFiring, fireCooldown: 0.05 } : u
      ),
    }));
    if (simUnitsRef.current) {
      simUnitsRef.current = simUnitsRef.current.map((u) =>
        idSet.has(u.id) ? { ...u, firing: nextFiring, fireCooldown: 0.05 } : u
      );
    }
    notify(nextFiring ? 'Continuous fire enabled' : 'Continuous fire stopped');
  }, [notify]);

  const handleToggleLiveRecording = useCallback(() => {
    if (liveRecordingRef.current && liveRecorderRef.current) {
      liveRecorderRef.current.stop();
      return;
    }
    const screenCanvas = canvasRef.current;
    if (!screenCanvas || typeof MediaRecorder === 'undefined' || !screenCanvas.captureStream) {
      notify('Video recording is not supported in this browser');
      return;
    }
    try {
      const cfg = recSettingsRef.current;
      let captureCanvas: HTMLCanvasElement = screenCanvas;
      if (cfg.resolution === '720p' || cfg.resolution === '1080p') {
        const out = document.createElement('canvas');
        out.width = cfg.resolution === '1080p' ? 1920 : 1280;
        out.height = cfg.resolution === '1080p' ? 1080 : 720;
        recordCanvasRef.current = out;
        captureCanvas = out;
      } else {
        recordCanvasRef.current = null;
      }

      const bitrate =
        cfg.quality === 'ultra'
          ? 14_000_000
          : cfg.quality === 'high'
            ? 8_000_000
            : 4_000_000;

      const stream = captureCanvas.captureStream(cfg.fps);
      const mimeType = pickVideoMimeType();
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: bitrate,
      });
      liveChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) liveChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        recordCanvasRef.current = null;
        const blob = new Blob(liveChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `${sceneRef.current.title.toLowerCase().replace(/\s+/g, '-') || 'battle-atlas'}-recording.webm`;
        link.href = url;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        liveRecorderRef.current = null;
        setLiveRecording(false);
        notify('Battle video saved (.webm)');
      };
      recorder.start(250);
      liveRecorderRef.current = recorder;
      setLiveRecording(true);
      setRecordModalOpen(false);
      setExportOpen(false);
      setLayersOpen(false);
    } catch {
      recordCanvasRef.current = null;
      notify('Could not start video recording');
    }
  }, [notify]);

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
      if (inInput) return;

      const k = e.key.toLowerCase();

      if (k === 'escape') {
        e.preventDefault();
        if (pickingBrigadeForPortraitIdRef.current) {
          setPickingBrigadeForPortraitId(null);
          notify('Portrait attachment cancelled');
          return;
        }
        if (liveRecordingRef.current) {
          handleToggleLiveRecording();
          return;
        }
        if (recordModalOpen) {
          setRecordModalOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (screenRef.current !== 'game') {
          if (screenRef.current === 'map-select') setScreen('menu');
          return;
        }
        if (cinema) {
          setCinema(false);
          return;
        }
        if (exportOpen) {
          if (chronicleExportProgress === null) setExportOpen(false);
          return;
        }
        if (layersOpen) {
          setLayersOpen(false);
          return;
        }
        setEscapeOpen((o) => !o);
        return;
      }

      if (screenRef.current !== 'game' || escapeOpenRef.current || settingsOpen || exportOpen || recordModalOpen) {
        return;
      }

      // T toggles clean recording on/off at any time
      if (k === 't' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleToggleLiveRecording();
        return;
      }

      if (liveRecordingRef.current) {
        // Allow Space pause/play even during clean recording!
        if (e.code === 'Space') {
          e.preventDefault();
          if (modeRef.current === 'chronicle') {
            setChroniclePlaying((p) => !p);
          } else {
            setSimRunning((r) => !r);
          }
        }
        return;
      }

      // Space toggles Pause / Play
      if (e.code === 'Space') {
        e.preventDefault();
        if (modeRef.current === 'chronicle') {
          setChroniclePlaying((p) => !p);
        } else {
          setSimRunning((r) => {
            const next = !r;
            notify(next ? 'Resumed' : 'Paused');
            return next;
          });
        }
        return;
      }

      // R toggles continuous fire on selected unit(s)
      if (k === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        toggleContinuousFireSelected();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && k === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && k === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }

      if (k === 'delete' || k === 'backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (k === 'h') {
        setCinema((c) => !c);
      } else if (k === 'v') selectTool('select');
      else if (k === 'u') selectTool('unit');
      else if (k === 'a') selectTool('arrow');
      else if (k === 'f') selectTool('flag');
      else if (k === 'p') selectTool('portrait');
      else if (k === 'l') selectTool('label');
      else if (k === 'e') selectTool('effect');
      else if (k === 'm') selectTool('order');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    chronicleExportProgress,
    cinema,
    deleteSelected,
    duplicateSelected,
    exportOpen,
    handleToggleLiveRecording,
    layersOpen,
    notify,
    recordModalOpen,
    redo,
    selectTool,
    settingsOpen,
    toggleContinuousFireSelected,
    undo,
  ]);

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
      setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-4000), d] }));
    } else if (cfg.effectBrush === 'crater') {
      const runCrater = () => {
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
        setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-4000), d] }));
      };
      if (!simRunningRef.current) queuedEffectActionsRef.current.push(runCrater);
      else runCrater();
    } else if (cfg.effectBrush === 'smoke') {
      const runSmoke = () => effects.spawnSmokePuff(wx, wy, r * 1.15);
      if (!simRunningRef.current) queuedEffectActionsRef.current.push(runSmoke);
      else runSmoke();
    } else if (cfg.effectBrush === 'dust') {
      const runDust = () => effects.spawnDust(wx, wy, r);
      if (!simRunningRef.current) queuedEffectActionsRef.current.push(runDust);
      else runDust();
    } else if (cfg.effectBrush === 'eraser') {
      setScene((prev) => ({
        ...prev,
        decals: prev.decals.filter((d) => Math.hypot(d.x - wx, d.y - wy) > r * 1.2),
        burnSites: prev.burnSites.filter((b) => Math.hypot(b.x - wx, b.y - wy) > r * 1.4),
      }));
    }
  }, []);

  const attachExistingPortraitToUnit = useCallback(
    (portraitId: string, unit: BattleUnit) => {
      commitScene((prev) => ({
        ...prev,
        portraits: syncAttachedPortraits(
          prev.units,
          prev.portraits.map((p) => {
            if (p.id === portraitId) {
              return {
                ...p,
                attachedUnitId: unit.id,
                offsetX: 0,
                offsetY: -74,
                anchorX: null,
                anchorY: null,
                visible: true,
                title: p.title || unit.division || unit.corps,
              };
            }
            // Detach any other portrait previously attached to this same unit
            if (p.attachedUnitId === unit.id) {
              return { ...p, attachedUnitId: null };
            }
            return p;
          })
        ),
      }));
      setPickingBrigadeForPortraitId(null);
      setSelection({ kind: 'portrait', ids: [portraitId] });
      battleAudio.playPlace();
      notify(`Portrait attached to ${unit.name}`);
    },
    [commitScene, notify]
  );

  const assignMarchOrAttackOrder = useCallback(
    (wx: number, wy: number, preserveFormation = false) => {
      const sel = selectionRef.current;
      if (!sel || sel.kind !== 'unit' || sel.ids.length === 0) return;

      const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
      const hitUnit = hitTestUnitAt(wx, wy, activeUnits);
      const idSet = new Set(sel.ids);
      const firstSelected = activeUnits.find((u) => idSet.has(u.id));
      const now = performance.now();
      const prevClick = lastRightClickRef.current;

      if (hitUnit && firstSelected && !idSet.has(hitUnit.id)) {
        const coalSel = FACTIONS[firstSelected.faction].coalition;
        const coalTgt = FACTIONS[hitUnit.faction].coalition;
        if (coalSel !== 'neutral' && coalTgt !== 'neutral' && coalSel !== coalTgt) {
          const isDoubleClick =
            now - prevClick.time < 420 && prevClick.targetId === hitUnit.id;
          lastRightClickRef.current = { time: now, targetId: hitUnit.id };

          const isPaused = !simRunningRef.current;
          const applyOrder = (u: BattleUnit): BattleUnit => {
            if (!idSet.has(u.id)) return u;
            const faceAngle = isPaused
              ? u.angle
              : Math.atan2(hitUnit.y - u.y, hitUnit.x - u.x);
            return {
              ...u,
              angle: faceAngle,
              queuedAngle: null,
              pendingTurnToTarget: true,
              targetUnitId: hitUnit.id,
              charging: isDoubleClick,
              chargeCooldown: 0,
              chargeCycleTarget: null,
              chargeReturnUnitId: null,
              targetX: null,
              targetY: null,
              waypoints: undefined,
              firing: !isDoubleClick,
              fireCooldown: 0.05,
            };
          };

          setScene((prev) => ({
            ...prev,
            units: prev.units.map(applyOrder),
          }));
          if (simUnitsRef.current) {
            simUnitsRef.current = simUnitsRef.current.map(applyOrder);
          }
          battleAudio.playPlace();
          notify(
            isDoubleClick
              ? `Charging ${hitUnit.name}!`
              : isPaused
                ? `Attack queued: ${hitUnit.name}`
                : `Attacking ${hitUnit.name}`
          );
          return;
        }
      }

      lastRightClickRef.current = { time: now, targetId: null };

      // Move individual selected brigade(s) via right-click (Alt+Right preserves exact formation)
      const selectedUnits = activeUnits.filter((u) => idSet.has(u.id));
      const count = selectedUnits.length;
      const cx =
        count > 0 ? selectedUnits.reduce((acc, u) => acc + u.x, 0) / count : wx;
      const cy =
        count > 0 ? selectedUnits.reduce((acc, u) => acc + u.y, 0) / count : wy;

      const applyMove = (units: BattleUnit[]): BattleUnit[] => {
        let idx = 0;
        return units.map((u) => {
          if (!idSet.has(u.id)) return u;
          if (preserveFormation && count > 1) {
            return {
              ...u,
              targetX: wx + (u.x - cx),
              targetY: wy + (u.y - cy),
              targetUnitId: null,
              charging: false,
              chargeCycleTarget: null,
              chargeReturnUnitId: null,
              pendingTurnToTarget: false,
              queuedAngle: u.angle,
              waypoints: undefined,
            };
          }
          const offset = count > 1 ? (idx++ - (count - 1) / 2) * 44 : 0;
          return {
            ...u,
            targetX: wx + offset,
            targetY: wy,
            targetUnitId: null,
            charging: false,
            chargeCycleTarget: null,
            chargeReturnUnitId: null,
            pendingTurnToTarget: false,
            queuedAngle: null,
            waypoints: undefined,
          };
        });
      };

      setScene((prev) => ({
        ...prev,
        units: applyMove(prev.units),
      }));
      if (simUnitsRef.current) {
        simUnitsRef.current = applyMove(simUnitsRef.current);
      }
      battleAudio.playPlace();
      notify(
        preserveFormation && count > 1
          ? 'Marching in formation'
          : count > 1
            ? 'Brigades marching'
            : 'Brigade marching'
      );
    },
    [notify]
  );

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

    if (e.button === 2) {
      rightOrientPreviewRef.current = null;
      dragRef.current = {
        kind: 'rightCandidate',
        startSx: sx,
        startSy: sy,
        startWx: world.x,
        startWy: world.y,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
      };
      return;
    }

    if (e.button === 1 || activeTool === 'pan' || mode === 'chronicle') {
      if (mode === 'chronicle' && directorCamRef.current) {
        setDirectorCam(false);
      }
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

    // Pick brigade on map to attach an existing unattached portrait
    if (pickingBrigadeForPortraitIdRef.current) {
      const portraitId = pickingBrigadeForPortraitIdRef.current;
      const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
      const clickedUnit = hitTestUnitAt(world.x, world.y, activeUnits);
      if (clickedUnit) {
        attachExistingPortraitToUnit(portraitId, clickedUnit);
      } else {
        setPickingBrigadeForPortraitId(null);
        notify('Portrait attachment cancelled');
      }
      return;
    }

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
        imageUrl: placement.portraitImageUrl ?? preset.imageUrl,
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
      if (selectionRef.current?.kind === 'unit' && selectionRef.current.ids.length > 0) {
        assignMarchOrAttackOrder(world.x, world.y);
      } else {
        notify('Select one or more brigades first');
      }
      return;
    }

    // Select & Move tool
    const currentHitScene: BattleScene = simUnitsRef.current
      ? {
          ...sceneRef.current,
          units: simUnitsRef.current,
          portraits: syncAttachedPortraits(simUnitsRef.current, sceneRef.current.portraits),
        }
      : sceneRef.current;

    const hit: HitResult = hitTestScene(
      world.x,
      world.y,
      currentHitScene,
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
    if (e.shiftKey && hit.type === 'unit' && prevSel?.kind === 'unit') {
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

    const updateRightOrientOverlay = (
      startWx: number,
      startWy: number,
      inPlace: boolean,
      preserveFormation: boolean,
      selIds: string[],
      wx: number,
      wy: number,
      snap15: boolean
    ) => {
      let ang = Math.atan2(wy - startWy, wx - startWx);
      if (snap15) {
        const step = Math.PI / 12;
        ang = Math.round(ang / step) * step;
      }
      const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
      const idSet = new Set(selIds);
      const selected = activeUnits.filter((u) => idSet.has(u.id));
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const count = selected.length;
      const spacing = 54;
      const cx =
        count > 0 ? selected.reduce((acc, u) => acc + u.x, 0) / count : startWx;
      const cy =
        count > 0 ? selected.reduce((acc, u) => acc + u.y, 0) / count : startWy;
      const sumSin = selected.reduce((acc, u) => acc + Math.sin(u.angle), 0);
      const sumCos = selected.reduce((acc, u) => acc + Math.cos(u.angle), 0);
      const avgAng = count > 0 ? Math.atan2(sumSin, sumCos) : ang;
      const deltaAng = ang - avgAng;
      const cosD = Math.cos(deltaAng);
      const sinD = Math.sin(deltaAng);

      const previewUnits = selected.map((u, idx) => {
        if (inPlace) {
          return { ...u, angle: ang };
        }
        if (preserveFormation && count > 1) {
          const rx = u.x - cx;
          const ry = u.y - cy;
          return {
            ...u,
            x: startWx + rx * cosD - ry * sinD,
            y: startWy + rx * sinD + ry * cosD,
            angle: u.angle + deltaAng,
          };
        }
        const offset = count > 1 ? (idx - (count - 1) / 2) * spacing : 0;
        return {
          ...u,
          x: startWx + perpX * offset,
          y: startWy + perpY * offset,
          angle: ang,
        };
      });
      rightOrientPreviewRef.current = {
        units: previewUnits,
        arrowFrom: { x: startWx, y: startWy },
        arrowTo: { x: wx, y: wy },
        inPlace,
      };
    };

    if (drag.kind === 'rightCandidate') {
      if (Math.hypot(sx - drag.startSx, sy - drag.startSy) > 7) {
        const sel = selectionRef.current;
        if (modeRef.current !== 'chronicle' && sel?.kind === 'unit' && sel.ids.length > 0) {
          const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
          const hitAtStart = hitTestUnitAt(drag.startWx, drag.startWy, activeUnits);
          const inPlace = Boolean(hitAtStart && sel.ids.includes(hitAtStart.id));
          const preserveFormation = e.altKey;
          dragRef.current = {
            kind: 'rightOrient',
            startWx: drag.startWx,
            startWy: drag.startWy,
            inPlace,
            preserveFormation,
            selIds: sel.ids,
          };
          updateRightOrientOverlay(
            drag.startWx,
            drag.startWy,
            inPlace,
            preserveFormation,
            sel.ids,
            world.x,
            world.y,
            e.shiftKey
          );
        } else {
          dragRef.current = {
            kind: 'pan',
            startSx: drag.startSx,
            startSy: drag.startSy,
            camX: drag.camX,
            camY: drag.camY,
          };
        }
      }
      return;
    }

    if (drag.kind === 'rightOrient') {
      const preserveFormation = e.altKey || drag.preserveFormation;
      updateRightOrientOverlay(
        drag.startWx,
        drag.startWy,
        drag.inPlace,
        preserveFormation,
        drag.selIds,
        world.x,
        world.y,
        e.shiftKey
      );
      return;
    }

    if (drag.kind === 'pan') {
      const cam = cameraRef.current;
      cam.x = drag.camX - (sx - drag.startSx) / cam.zoom;
      cam.y = drag.camY - (sy - drag.startSy) / cam.zoom;
      return;
    }

    if (drag.kind === 'rotate') {
      const u = (simUnitsRef.current ?? sceneRef.current.units).find((item) => item.id === drag.unitId);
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
          const movedUnits = prev.units.map((u) =>
            idSet.has(u.id) ? { ...u, x: u.x + dx, y: u.y + dy } : u
          );
          return {
            ...prev,
            units: movedUnits,
            portraits: syncAttachedPortraits(movedUnits, prev.portraits),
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
            portraits: prev.portraits.map((p) => {
              if (!idSet.has(p.id)) return p;
              if (p.attachedUnitId) {
                return {
                  ...p,
                  x: p.x + dx,
                  y: p.y + dy,
                  offsetX: (p.offsetX ?? 0) + dx,
                  offsetY: (p.offsetY ?? -74) + dy,
                };
              }
              return { ...p, x: p.x + dx, y: p.y + dy };
            }),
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

    rightOrientPreviewRef.current = null;

    if (!drag || !world) {
      marqueeRef.current = null;
      return;
    }

    if (drag.kind === 'rightCandidate') {
      if (modeRef.current === 'chronicle') return;
      assignMarchOrAttackOrder(drag.startWx, drag.startWy, e.altKey);
      return;
    }

    if (drag.kind === 'rightOrient') {
      if (modeRef.current === 'chronicle') return;
      const preserveFormation = e.altKey || drag.preserveFormation;
      const dx = world.x - drag.startWx;
      const dy = world.y - drag.startWy;
      if (Math.hypot(dx, dy) < 6) {
        assignMarchOrAttackOrder(drag.startWx, drag.startWy, preserveFormation);
        return;
      }
      let ang = Math.atan2(dy, dx);
      if (e.shiftKey) {
        const step = Math.PI / 12;
        ang = Math.round(ang / step) * step;
      }
      const idSet = new Set(drag.selIds);
      const isPaused = !simRunningRef.current;
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const count = drag.selIds.length;
      const spacing = 54;
      const activeUnits = simUnitsRef.current ?? sceneRef.current.units;
      const selected = activeUnits.filter((u) => idSet.has(u.id));
      const cx =
        selected.length > 0
          ? selected.reduce((acc, u) => acc + u.x, 0) / selected.length
          : drag.startWx;
      const cy =
        selected.length > 0
          ? selected.reduce((acc, u) => acc + u.y, 0) / selected.length
          : drag.startWy;
      const sumSin = selected.reduce((acc, u) => acc + Math.sin(u.angle), 0);
      const sumCos = selected.reduce((acc, u) => acc + Math.cos(u.angle), 0);
      const avgAng = selected.length > 0 ? Math.atan2(sumSin, sumCos) : ang;
      const deltaAng = ang - avgAng;
      const cosD = Math.cos(deltaAng);
      const sinD = Math.sin(deltaAng);

      const applyOrient = (units: BattleUnit[]): BattleUnit[] => {
        let idx = 0;
        return units.map((u) => {
          if (!idSet.has(u.id)) return u;
          if (drag.inPlace) {
            return {
              ...u,
              angle: isPaused ? u.angle : ang,
              queuedAngle: isPaused ? ang : null,
              targetUnitId: null,
              charging: false,
              chargeCycleTarget: null,
              chargeReturnUnitId: null,
              pendingTurnToTarget: false,
            };
          }
          if (preserveFormation && selected.length > 1) {
            const rx = u.x - cx;
            const ry = u.y - cy;
            return {
              ...u,
              targetX: drag.startWx + rx * cosD - ry * sinD,
              targetY: drag.startWy + rx * sinD + ry * cosD,
              targetUnitId: null,
              charging: false,
              chargeCycleTarget: null,
              chargeReturnUnitId: null,
              pendingTurnToTarget: false,
              queuedAngle: u.angle + deltaAng,
              waypoints: undefined,
            };
          }
          const offset = count > 1 ? (idx++ - (count - 1) / 2) * spacing : 0;
          return {
            ...u,
            targetX: drag.startWx + perpX * offset,
            targetY: drag.startWy + perpY * offset,
            targetUnitId: null,
            charging: false,
            chargeCycleTarget: null,
            chargeReturnUnitId: null,
            pendingTurnToTarget: false,
            queuedAngle: ang,
            waypoints: undefined,
          };
        });
      };

      setScene((prev) => ({
        ...prev,
        units: applyOrient(prev.units),
      }));
      if (simUnitsRef.current) {
        simUnitsRef.current = applyOrient(simUnitsRef.current);
      }
      battleAudio.playPlace();
      if (drag.inPlace) {
        notify(isPaused ? 'Facing queued — unpause (Space) to turn' : 'Brigade facing updated');
      } else if (preserveFormation && count > 1) {
        notify('Marching & rotating in formation');
      } else {
        notify(count > 1 ? 'Brigades marching & orienting' : 'Brigade marching & orienting');
      }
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
        const units = simUnitsRef.current ?? sceneRef.current.units;
        const ids = units
          .filter(
            (u) =>
              u.visible !== false &&
              (u.fadeOpacity ?? (u.strength <= 0 ? 0 : 1)) > 0.08 &&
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
        division: cfg.division.trim() || cfg.corps.trim() || 'Independent',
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
        fadeOpacity: 1,
      };
      commitScene((prev) => ({ ...prev, units: [...prev.units, nu] }));
      if (simUnitsRef.current) simUnitsRef.current = [...simUnitsRef.current, { ...nu }];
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
        const runCannon = () => {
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
              setScene((prev) => ({ ...prev, decals: [...prev.decals.slice(-4000), d] }));
            }
          );
          battleAudio.playCannon(1.0);
        };
        if (!simRunningRef.current) {
          queuedEffectActionsRef.current.push(runCannon);
          notify('Cannonade queued until unpaused');
        } else {
          runCannon();
        }
      } else if (brush === 'volley') {
        const runVolley = () => {
          const dist = Math.hypot(world.x - drag.startWx, world.y - drag.startWy);
          if (dist < 14) {
            effects.spawnMusketVolley(drag.startWx - 32, drag.startWy, drag.startWx + 32, drag.startWy, -Math.PI / 2, 1.2);
          } else {
            const lineAng = Math.atan2(world.y - drag.startWy, world.x - drag.startWx);
            effects.spawnMusketVolley(drag.startWx, drag.startWy, world.x, world.y, lineAng - Math.PI / 2, 1.25);
          }
          battleAudio.playMusketVolley(9);
        };
        if (!simRunningRef.current) {
          queuedEffectActionsRef.current.push(runVolley);
          notify('Volley queued until unpaused');
        } else {
          runVolley();
        }
      }
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (modeRef.current === 'chronicle' && directorCamRef.current) {
      setDirectorCam(false);
    }
    const rect = canvas.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setZoomClamped(cameraRef.current.zoom * factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  const activeKeyframeIndex = useMemo(() => {
    if (chronicleScene.keyframes.length === 0) return 0;
    const idxA = Math.floor(timelinePos);
    const rawT = timelinePos - idxA;
    return rawT > 0.35 ? Math.min(chronicleScene.keyframes.length - 1, idxA + 1) : idxA;
  }, [chronicleScene.keyframes.length, timelinePos]);

  const handleAddKeyframe = () => {
    const curChron = chronicleSceneRef.current;
    const nextNum = curChron.keyframes.length + 1;
    const sampledUnits = sampleChronicleScene(
      curChron,
      chronicleSnapshotsRef.current,
      timelinePosRef.current
    ).scene.units;
    const overrides: Keyframe['units'] = {};
    for (const u of sampledUnits) {
      overrides[u.id] = {
        x: u.x,
        y: u.y,
        angle: u.angle,
        formation: u.formation,
        strength: u.strength,
        status: u.status,
        firing: u.firing,
        visible: u.visible,
        charging: u.charging,
        targetUnitId: u.targetUnitId,
      };
    }
    const nk: Keyframe = {
      id: uid('kf'),
      timeLabel: `Phase ${nextNum}`,
      title: `Stage ${nextNum}`,
      caption: 'Recorded snapshot of the chronicle battlefield.',
      duration: 5,
      units: overrides,
      arrows: curChron.arrows.map((a) => ({ ...a })),
      burnSites: curChron.burnSites.map((b) => ({ ...b })),
    };
    setChronicleScene((prev) => ({ ...prev, keyframes: [...prev.keyframes, nk] }));
    const nextIdx = curChron.keyframes.length;
    timelinePosRef.current = nextIdx;
    setTimelinePos(nextIdx);
    notify('Keyframe added to Chronicle');
  };

  // Video & PNG Export Handlers
  const handleExportChronicleVideo = () => {
    const curChron = chronicleSceneRef.current;
    const terrain = chronicleTerrainRef.current ?? terrainRef.current;
    if (!terrain || curChron.keyframes.length < 2 || typeof MediaRecorder === 'undefined') {
      notify('Chronicle video requires keyframes and browser MediaRecorder');
      return;
    }

    const out = document.createElement('canvas');
    out.width = 1280;
    out.height = 720;
    const ctx = out.getContext('2d');
    if (!ctx || !out.captureStream) {
      notify('Canvas capture is unavailable');
      return;
    }

    const expEffects = new EffectsEngine();
    expEffects.rebuildDecals(curChron.decals);
    let stampedCount = curChron.decals.length;
    const firedBursts = new Set<string>();
    const fireTimers = new Map<string, UnitFireTimer>();
    const snaps = resolveKeyframeSnapshots(curChron.units, curChron.keyframes);
    const mimeType = pickVideoMimeType();
    const stream = out.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 5_000_000,
    });
    const chunks: Blob[] = [];
    chronicleExportAbortRef.current = false;

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      setChronicleExportProgress(null);
      if (chronicleExportAbortRef.current) {
        notify('Video export cancelled');
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${curChron.title.toLowerCase().replace(/\s+/g, '-') || 'battle-atlas'}-chronicle.webm`;
      link.href = url;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify('Chronicle video exported (.webm)');
    };

    setChronicleExportProgress(0);
    recorder.start(250);

    const kfs = curChron.keyframes;
    let pos = 0;
    let simClock = 0;
    const fps = 30;
    const dt = 1 / fps;
    const videoCam: CameraState = { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.51, zoom: 0.34 };

    const stepFrame = () => {
      if (chronicleExportAbortRef.current) {
        recorder.stop();
        return;
      }
      const idx = Math.floor(pos);
      const dur = Math.max(2, kfs[Math.min(kfs.length - 1, idx)]?.duration ?? 5) / Math.max(0.5, simSpeedRef.current);
      pos += dt / dur;
      simClock += dt;

      const clamped = Math.min(kfs.length - 1, pos);
      const sampled = sampleChronicleScene(curChron, snaps, clamped);
      const frameScene: BattleScene = {
        ...sampled.scene,
        portraits: syncAttachedPortraits(sampled.scene.units, sampled.scene.portraits),
      };

      const decalsNow = computeChronicleDecalsUpTo(curChron, clamped);
      for (let i = stampedCount; i < decalsNow.length; i++) {
        expEffects.stampDecalToCanvas(decalsNow[i]);
      }
      stampedCount = decalsNow.length;

      const idxA = Math.min(kfs.length - 1, Math.floor(clamped));
      const rawT = clamped - Math.floor(clamped);
      const curKf = kfs[idxA];
      if (curKf?.bursts) {
        for (let bIdx = 0; bIdx < curKf.bursts.length; bIdx++) {
          const b = curKf.bursts[bIdx];
          const bKey = `${idxA}-${bIdx}`;
          if (!firedBursts.has(bKey) && (rawT >= (b.atT ?? 0.08) || idxA === kfs.length - 1)) {
            firedBursts.add(bKey);
            fireBurstItem(b, expEffects, false);
          }
        }
      }

      stepChronicleEffects(frameScene.units, dt, expEffects, false, fireTimers, curChron.mapPreset);
      expEffects.step(dt, frameScene.burnSites, layersRef.current.smoke);

      const sampledCam = sampleChronicleCamera(kfs, clamped);
      const exportCam: CameraState = sampledCam
        ? { x: sampledCam.x, y: sampledCam.y, zoom: sampledCam.zoom * 0.85 }
        : videoCam;

      const kfCaption = kfs[sampled.activeIndex];
      renderBattleCanvas(
        ctx,
        out.width,
        out.height,
        frameScene,
        terrain,
        expEffects,
        exportCam,
        layersRef.current,
        simClock,
        {
          activeTool: 'select',
          placement: placementRef.current,
          hoverWorld: null,
          dragStartWorld: null,
          marquee: null,
          selection: null,
          hideGizmos: true,
          captionOverlay: kfCaption
            ? {
                timeLabel: kfCaption.timeLabel,
                title: kfCaption.title,
                caption: kfCaption.caption,
              }
            : null,
        }
      );

      setChronicleExportProgress(Math.min(1, clamped / Math.max(1, kfs.length - 1)));

      if (pos < kfs.length - 1 + 0.12) {
        window.setTimeout(stepFrame, 1000 / fps);
      } else {
        recorder.stop();
      }
    };

    window.setTimeout(stepFrame, 20);
  };

  const handleExportPng = (fullMap: boolean) => {
    const isChron = mode === 'chronicle';
    const terrain = isChron ? (chronicleTerrainRef.current ?? terrainRef.current) : terrainRef.current;
    const effects = isChron ? (chronicleEffectsRef.current ?? effectsRef.current) : effectsRef.current;
    if (!terrain || !effects) return;

    const baseUnits = simUnitsRef.current ?? scene.units;
    const exportScene: BattleScene = isChron
      ? (() => {
          const s = sampleChronicleScene(chronicleScene, chronicleSnapshots, timelinePos).scene;
          return { ...s, portraits: syncAttachedPortraits(s.units, s.portraits) };
        })()
      : {
          ...scene,
          units: baseUnits,
          portraits: syncAttachedPortraits(baseUnits, scene.portraits),
        };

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
    link.download = `${(isChron ? chronicleScene.title : scene.title).toLowerCase().replace(/\s+/g, '-') || 'battle-atlas'}.png`;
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
      simUnitsRef.current = null;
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
      simUnitsRef.current = null;
      setSelection(null);
      effectsRef.current?.clearTransient();
      timelinePosRef.current = 0;
      setTimelinePos(0);
    }
    notify(`Switched to ${getScenarioLabel(preset)}`);
  };

  const resetActiveBattleTo = (targetId: BattleScenarioId) => {
    const fresh = buildScenarioById(targetId);
    const freshChron = buildChronicleById(targetId);
    setSimRunning(false);
    setChroniclePlaying(false);
    battleMinutesRef.current = getScenarioStartMinutes(targetId);
    queuedEffectActionsRef.current = [];
    simUnitsRef.current = fresh.units.map((u) => ({ ...u }));
    simSnapshotRef.current = cloneScene(fresh);
    effectsRef.current?.clearTransient();
    effectsRef.current?.rebuildDecals([]);
    chronicleEffectsRef.current?.clearTransient();
    chronicleEffectsRef.current?.rebuildDecals([]);
    timelinePosRef.current = 0;
    setTimelinePos(0);
    lastBurstIdxRef.current = -1;
    chronicleDecalCountRef.current = -1;
    chronicleFiredBurstsRef.current.clear();
    chronicleDamageRef.current.clear();
    setChronicleScene(freshChron);
    commitScene(() => fresh);
    setSelection(null);
    fitCamera();
    notify(`${getScenarioLabel(targetId)} loaded (Paused)`);
  };

  const handleResetScenario = () => {
    const cur = sceneRef.current.mapPreset;
    const targetId: BattleScenarioId =
      cur === 'quatre_bras' || cur === 'ligny' ? cur : 'waterloo';
    resetActiveBattleTo(targetId);
  };

  const prussiansHidden = scene.units.some((u) => u.faction === 'prussia' && u.visible === false);
  const togglePrussians = () => {
    const show = prussiansHidden;
    commitScene((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.faction === 'prussia' ? { ...u, visible: show } : u)),
      portraits: prev.portraits.map((p) => (p.faction === 'prussia' ? { ...p, visible: show } : p)),
    }));
    if (simUnitsRef.current) {
      simUnitsRef.current = simUnitsRef.current.map((u) =>
        u.faction === 'prussia' ? { ...u, visible: show } : u
      );
    }
  };

  const canvasCursor =
    pickingBrigadeForPortraitId
      ? 'cursor-crosshair'
      : activeTool === 'pan' || mode === 'chronicle'
        ? 'cursor-grab active:cursor-grabbing'
        : activeTool === 'select'
          ? 'cursor-default'
          : 'cursor-crosshair';

  const hideAllUi = cinema || liveRecording;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0b0c0e] text-[#f1ece1]">
      {screen === 'menu' && (
        <MainMenu
          onPlay={() => setScreen('map-select')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'map-select' && (
        <MapSelectScreen
          onSelectScenario={(id) => {
            resetActiveBattleTo(id);
            setScreen('game');
            setMode('simulate');
            setSimRunning(false);
            setEscapeOpen(false);
            battleAudio.playPlace();
          }}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'game' && (
        <>
          {!hideAllUi && (
            <TopBar
              mode={mode}
              onModeChange={handleModeChange}
              onOpenRecord={() => setRecordModalOpen(true)}
              onOpenExport={() => setExportOpen(true)}
            />
          )}

          {mode === 'oob' ? (
            <OrderOfBattleView
              title={scene.title}
              subtitle={scene.subtitle}
              units={scene.units}
              onFocusUnit={(u) => {
                setMode('simulate');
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
              {!hideAllUi && mode !== 'chronicle' && (
                <ToolRail
                  activeTool={activeTool}
                  onSelectTool={selectTool}
                  canUndo={history.past.length > 0}
                  canRedo={history.future.length > 0}
                  onUndo={undo}
                  onRedo={redo}
                  muted={settings.muted}
                  onToggleMute={() => updateSettings({ muted: !settings.muted })}
                  onEnterCinema={() => setCinema(true)}
                />
              )}

              {!hideAllUi && mode !== 'chronicle' && drawerOpen && (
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

                {/* Top-left map title, layers menu, and Map-mode Reset button */}
                {!hideAllUi && (
                  <div className="absolute top-3.5 left-3.5 z-10 flex items-start gap-2">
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

                    {mode === 'simulate' && (
                      <>
                        <button
                          type="button"
                          onClick={handleResetScenario}
                          title={`Reset ${getScenarioLabel(scene.mapPreset)}`}
                          className="h-9 px-3 rounded bg-[#0e1014]/88 hover:bg-[#1a1d24] border border-[#c8a65e]/25 backdrop-blur-sm flex items-center gap-1.5 text-xs text-[#e6dfd0] cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#c8a65e]" />
                          Reset
                        </button>

                        <button
                          type="button"
                          onClick={() => setSimRunning((r) => !r)}
                          title="Pause or Resume (Space)"
                          className={`h-9 px-3 rounded border backdrop-blur-sm flex items-center gap-1.5 text-xs cursor-pointer transition-colors whitespace-nowrap ${
                            simRunning
                              ? 'bg-[#0e1014]/88 hover:bg-[#1a1d24] border-[#c8a65e]/25 text-[#e6dfd0]'
                              : 'bg-[#8c1d22]/80 hover:bg-[#a62329] border-[#e89894]/40 text-[#f8e7e7]'
                          }`}
                        >
                          {simRunning ? (
                            <>
                              <Pause className="w-3.5 h-3.5 text-[#c8a65e]" />
                              Running
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              Paused
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setSettings((s) => ({ ...s, shootingDamage: !s.shootingDamage }))
                          }
                          title="Toggle light shooting attrition in Simulate mode"
                          className={`h-9 px-3 rounded border backdrop-blur-sm flex items-center gap-1.5 text-xs cursor-pointer transition-colors whitespace-nowrap ${
                            settings.shootingDamage
                              ? 'bg-[#0e1014]/88 hover:bg-[#1a1d24] border-[#c8a65e]/35 text-[#e6dfd0]'
                              : 'bg-[#0e1014]/70 hover:bg-[#1a1d24] border-white/15 text-[#9a9282]'
                          }`}
                        >
                          <Crosshair className="w-3.5 h-3.5 text-[#c8a65e]" />
                          {settings.shootingDamage ? 'Shot Dmg: On' : 'Shot Dmg: Off'}
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Top-right Hide Panels (only when NOT recording — all UI hidden during recording!) */}
                {!liveRecording && (
                  <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
                    {!cinema && mode === 'chronicle' && (
                      <button
                        type="button"
                        onClick={() => setCinema(true)}
                        className="h-9 px-3.5 rounded bg-[#0e1014]/88 hover:bg-[#161920] border border-[#c8a65e]/25 backdrop-blur-sm text-xs text-[#e6dfd0] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Hide Panels
                      </button>
                    )}

                    {cinema && (
                      <>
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
                      </>
                    )}
                  </div>
                )}

                {/* Bottom-right zoom cluster */}
                {!hideAllUi && (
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

                {/* Transient confirmation toast (never shown during recording) */}
                {toast && !liveRecording && (
                  <div
                    role="status"
                    className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded bg-[#0e1014]/92 border border-[#c8a65e]/45 text-xs text-[#f4efe3] shadow-lg"
                  >
                    {toast}
                  </div>
                )}
              </main>

              {!hideAllUi && mode !== 'chronicle' && (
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
                  onAttachPortraitAbove={(u, presetId) => {
                    const chosen =
                      PORTRAIT_PRESETS.find((p) => p.id === presetId) ??
                      PORTRAIT_PRESETS[0];
                    const existing = sceneRef.current.portraits.find(
                      (p) => p.attachedUnitId === u.id
                    );
                    if (existing) {
                      commitScene((prev) => ({
                        ...prev,
                        portraits: prev.portraits.map((p) =>
                          p.id === existing.id
                            ? {
                                ...p,
                                presetId: chosen.id,
                                name: chosen.name,
                                title: u.division || chosen.title,
                                faction: chosen.faction,
                                imageUrl: chosen.imageUrl,
                                x: u.x + (p.offsetX ?? 0),
                                y: u.y + (p.offsetY ?? -74),
                              }
                            : p
                        ),
                      }));
                      setSelection({ kind: 'portrait', ids: [existing.id] });
                    } else {
                      const np: BattlePortrait = {
                        id: uid('pt'),
                        presetId: chosen.id,
                        name: chosen.name,
                        title: u.division || chosen.title,
                        faction: chosen.faction,
                        imageUrl: chosen.imageUrl,
                        x: u.x,
                        y: u.y - 74,
                        scale: 0.68,
                        frameStyle: 'epic',
                        attachedUnitId: u.id,
                        offsetX: 0,
                        offsetY: -74,
                        visible: true,
                      };
                      commitScene((prev) => ({
                        ...prev,
                        portraits: [...prev.portraits, np],
                      }));
                      setSelection({ kind: 'portrait', ids: [np.id] });
                    }
                    battleAudio.playPlace();
                    notify(`Portrait attached to ${u.name}`);
                  }}
                  onAttachExistingPortrait={attachExistingPortraitToUnit}
                  onStartPickBrigadeForPortrait={(portraitId) => {
                    setPickingBrigadeForPortraitId((cur) =>
                      cur === portraitId ? null : portraitId
                    );
                    notify('Click a brigade on the map to attach portrait (Esc to cancel)');
                  }}
                  pickingBrigadeForPortraitId={pickingBrigadeForPortraitId}
                  onFormBigSquares={(ids) => {
                    const idSet = new Set(ids);
                    const eligible = (simUnitsRef.current ?? sceneRef.current.units).filter(
                      (u) => idSet.has(u.id) && (u.type === 'infantry' || u.type === 'guard')
                    );
                    if (eligible.length < 4) {
                      commitScene((prev) => ({
                        ...prev,
                        units: prev.units.map((u) =>
                          idSet.has(u.id) ? { ...u, formation: 'square' } : u
                        ),
                      }));
                      return;
                    }
                    const sideRadius = 18.5;
                    const patches = new Map<string, Partial<BattleUnit>>();
                    const fullGroups = Math.floor(eligible.length / 4);
                    for (let g = 0; g < fullGroups; g++) {
                      const grp = eligible.slice(g * 4, g * 4 + 4);
                      const cx = grp.reduce((sum, u) => sum + u.x, 0) / 4;
                      const cy = grp.reduce((sum, u) => sum + u.y, 0) / 4;
                      const baseAngle = grp[0].angle;
                      const cosF = Math.cos(baseAngle);
                      const sinF = Math.sin(baseAngle);
                      const rightX = -sinF;
                      const rightY = cosF;
                      const sides = [
                        { fwd: sideRadius, right: 0, rot: 0 },
                        { fwd: 0, right: sideRadius, rot: Math.PI / 2 },
                        { fwd: -sideRadius, right: 0, rot: Math.PI },
                        { fwd: 0, right: -sideRadius, rot: -Math.PI / 2 },
                      ];
                      grp.forEach((u, idx) => {
                        const s = sides[idx];
                        const tx = Math.round(cx + cosF * s.fwd + rightX * s.right);
                        const ty = Math.round(cy + sinF * s.fwd + rightY * s.right);
                        const ang = baseAngle + s.rot;
                        patches.set(u.id, {
                          formation: 'line',
                          targetX: tx,
                          targetY: ty,
                          queuedAngle: ang,
                          ...(simRunningRef.current ? {} : { x: tx, y: ty, angle: ang }),
                        });
                      });
                    }
                    eligible.slice(fullGroups * 4).forEach((u) => {
                      patches.set(u.id, { formation: 'square' });
                    });
                    commitScene((prev) => ({
                      ...prev,
                      units: prev.units.map((u) => {
                        const p = patches.get(u.id);
                        return p ? { ...u, ...p } : u;
                      }),
                    }));
                    if (simUnitsRef.current) {
                      simUnitsRef.current = simUnitsRef.current.map((u) => {
                        const p = patches.get(u.id);
                        return p ? { ...u, ...p } : u;
                      });
                    }
                    notify(`Formed ${fullGroups} big hollow square${fullGroups > 1 ? 's' : ''}`);
                  }}
                />
              )}
            </div>
          )}

          {mode !== 'oob' && !liveRecording && (
            <BottomBar
              mode={mode}
              cinema={cinema}
              simRunning={simRunning}
              simSpeed={simSpeed}
              units={scene.units}
              onToggleSim={() => {
                if (!simRunning && !simSnapshotRef.current) {
                  simSnapshotRef.current = cloneScene(sceneRef.current);
                }
                setSimRunning((r) => !r);
              }}
              onResetSim={() => {
                setSimRunning(false);
                battleMinutesRef.current = getScenarioStartMinutes(sceneRef.current.mapPreset);
                queuedEffectActionsRef.current = [];
                simUnitsRef.current = null;
                effectsRef.current?.clearTransient();
                if (simSnapshotRef.current) {
                  const cloned = cloneScene(simSnapshotRef.current);
                  setScene(cloned);
                  simUnitsRef.current = cloned.units.map((u) => ({ ...u }));
                  notify('Battle reset (Paused)');
                } else {
                  handleResetScenario();
                }
              }}
              onSpeedChange={setSimSpeed}
              keyframes={chronicleScene.keyframes}
              timelinePos={timelinePos}
              activeKeyframeIndex={activeKeyframeIndex}
              chroniclePlaying={chroniclePlaying}
              directorCam={directorCam}
              onToggleDirectorCam={() => {
                setDirectorCam((prev) => {
                  const next = !prev;
                  if (next) {
                    const targetCam = sampleChronicleCamera(
                      chronicleSceneRef.current.keyframes,
                      timelinePosRef.current
                    );
                    if (targetCam) {
                      cameraRef.current = { ...targetCam };
                      setZoomPct(Math.round(targetCam.zoom * 100));
                    }
                  }
                  return next;
                });
              }}
              onToggleChronicle={() => {
                if (timelinePos >= chronicleScene.keyframes.length - 1) {
                  timelinePosRef.current = 0;
                  setTimelinePos(0);
                  lastBurstIdxRef.current = -1;
                  chronicleDecalCountRef.current = -1;
                  chronicleFiredBurstsRef.current.clear();
                  chronicleEffectsRef.current?.clearTransient();
                }
                setChroniclePlaying((p) => !p);
              }}
              onSeekTimeline={(pos) => {
                timelinePosRef.current = pos;
                setTimelinePos(pos);
                lastBurstIdxRef.current = Math.floor(pos);
                chronicleDecalCountRef.current = -1;
                chronicleFiredBurstsRef.current.clear();
                if (directorCamRef.current) {
                  const targetCam = sampleChronicleCamera(
                    chronicleSceneRef.current.keyframes,
                    pos
                  );
                  if (targetCam) {
                    cameraRef.current = { ...targetCam };
                    setZoomPct(Math.round(targetCam.zoom * 100));
                  }
                }
              }}
              onAddKeyframe={handleAddKeyframe}
              onUpdateKeyframeCaption={(idx, caption) => {
                setChronicleScene((prev) => ({
                  ...prev,
                  keyframes: prev.keyframes.map((kf, i) =>
                    i === idx ? { ...kf, caption } : kf
                  ),
                }));
              }}
              onDeleteKeyframe={(idx) => {
                setChronicleScene((prev) => ({
                  ...prev,
                  keyframes: prev.keyframes.filter((_, i) => i !== idx),
                }));
                const next = Math.max(0, Math.min(idx - 1, chronicleScene.keyframes.length - 2));
                timelinePosRef.current = next;
                setTimelinePos(next);
                chronicleDecalCountRef.current = -1;
              }}
              onResetChronicle={() => {
                setChroniclePlaying(false);
                setDirectorCam(true);
                timelinePosRef.current = 0;
                setTimelinePos(0);
                lastBurstIdxRef.current = -1;
                chronicleDecalCountRef.current = -1;
                chronicleFiredBurstsRef.current.clear();
                chronicleEffectsRef.current?.clearTransient();
                chronicleEffectsRef.current?.rebuildDecals([]);
                const targetCam = sampleChronicleCamera(
                  chronicleSceneRef.current.keyframes,
                  0
                );
                if (targetCam) {
                  cameraRef.current = { ...targetCam };
                  setZoomPct(Math.round(targetCam.zoom * 100));
                }
              }}
            />
          )}

          <RecordModal
            open={recordModalOpen}
            settings={recSettings}
            onChange={(patch) => setRecSettings((prev) => ({ ...prev, ...patch }))}
            onStartRecording={handleToggleLiveRecording}
            onClose={() => setRecordModalOpen(false)}
          />

          <ExportModal
            open={exportOpen}
            mapPreset={scene.mapPreset}
            hasCustomMap={Boolean(scene.customMapUrl)}
            title={scene.title}
            subtitle={scene.subtitle}
            liveRecording={liveRecording}
            chronicleExportProgress={chronicleExportProgress}
            hasChronicleKeyframes={chronicleScene.keyframes.length >= 2}
            onClose={() => setExportOpen(false)}
            onTitleChange={(title, subtitle) =>
              setScene((prev) => ({ ...prev, title, subtitle }))
            }
            onToggleLiveRecording={handleToggleLiveRecording}
            onExportChronicleVideo={handleExportChronicleVideo}
            onCancelChronicleExport={() => {
              chronicleExportAbortRef.current = true;
            }}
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
            onResetScenario={handleResetScenario}
          />

          <EscapeMenu
            open={escapeOpen}
            onContinue={() => setEscapeOpen(false)}
            onOpenOptions={() => {
              setEscapeOpen(false);
              setSettingsOpen(true);
            }}
            onReturnToMainMenu={() => {
              setEscapeOpen(false);
              setChroniclePlaying(false);
              setScreen('menu');
            }}
          />
        </>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={updateSettings}
        onResetSavedScenario={() => {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(CHRONICLE_STORAGE_KEY);
          resetActiveBattleTo('waterloo');
          setSettingsOpen(false);
        }}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
