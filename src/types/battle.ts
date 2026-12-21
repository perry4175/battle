export const WORLD_WIDTH = 4000;
export const WORLD_HEIGHT = 2500;
export const WORLD_SCALE = WORLD_WIDTH / 2400;

export type FactionId =
  | 'france'
  | 'britain'
  | 'allied'
  | 'hanover'
  | 'brunswick'
  | 'prussia'
  | 'austria'
  | 'russia';

export type CoalitionId = 'french' | 'coalition' | 'neutral';

export interface FactionConfig {
  id: FactionId;
  name: string;
  shortName: string;
  coalition: CoalitionId;
  colorLight: string;
  colorDark: string;
  colorHighlight: string;
  colorBorder: string;
  arrowColor: string;
  trimColor: string;
  swatch: string;
}

export type UnitType =
  | 'infantry'
  | 'guard'
  | 'light_cavalry'
  | 'cavalry'
  | 'heavy_cavalry'
  | 'lancers'
  | 'artillery'
  | 'skirmisher'
  | 'hq';

export type Formation = 'line' | 'column' | 'square' | 'extended';

export type UnitScale = 'battalion' | 'brigade' | 'division' | 'corps';

export type UnitStatus =
  | 'steady'
  | 'engaged'
  | 'wavering'
  | 'routing'
  | 'destroyed';

export interface BattleUnit {
  id: string;
  name: string;
  corps: string;
  division: string;
  faction: FactionId;
  type: UnitType;
  formation: Formation;
  scale: UnitScale;
  x: number;
  y: number;
  angle: number;
  strength: number;
  maxStrength: number;
  morale: number;
  cohesion?: number;
  status: UnitStatus;
  guns?: number;
  firing?: boolean;
  visible?: boolean;
  targetX?: number | null;
  targetY?: number | null;
  targetUnitId?: string | null;
  charging?: boolean;
  chargeCooldown?: number;
  chargeCycleTarget?: { x: number; y: number } | null;
  chargeReturnUnitId?: string | null;
  pendingTurnToTarget?: boolean;
  queuedSingleFire?: boolean;
  arriveTimeMinutes?: number;
  waypoints?: Array<{ x: number; y: number }>;
  queuedAngle?: number | null;
  fireCooldown?: number;
  flashTimer?: number;
  fadeOpacity?: number;
  lineRatio?: number;
  marchTrail?: Array<{ x: number; y: number }>;
}

export type ArrowStyle = 'advance' | 'charge' | 'retreat' | 'bombardment';

export interface BattleArrow {
  id: string;
  faction: FactionId;
  style: ArrowStyle;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  width: number;
  label?: string;
  opacity?: number;
  progress?: number;
  luminous?: boolean;
}

export interface BattleFlag {
  id: string;
  faction: FactionId;
  x: number;
  y: number;
  scale: number;
  label?: string;
  style: 'standard' | 'pennant';
  raiseProgress?: number;
}

export type PortraitFrameStyle = 'epic' | 'plaque' | 'medallion' | 'banner';

export interface PortraitVariant {
  id: string;
  label: string;
  imageUrl: string;
}

export interface PortraitPreset {
  id: string;
  name: string;
  title: string;
  faction: FactionId;
  imageUrl?: string;
  variants?: PortraitVariant[];
  initials: string;
  monogramBg: string;
}

export interface BattlePortrait {
  id: string;
  presetId: string;
  name: string;
  title: string;
  faction: FactionId;
  imageUrl?: string;
  x: number;
  y: number;
  scale: number;
  frameStyle: PortraitFrameStyle;
  anchorX?: number | null;
  anchorY?: number | null;
  attachedUnitId?: string | null;
  offsetX?: number;
  offsetY?: number;
  visible?: boolean;
  fadeOpacity?: number;
}

export type LabelSize = 'sm' | 'md' | 'lg';
export type LabelTone = 'ivory' | 'brass' | 'faction';

export interface BattleLabel {
  id: string;
  text: string;
  subtext?: string;
  x: number;
  y: number;
  size: LabelSize;
  tone: LabelTone;
  faction?: FactionId;
}

export interface BurnSite {
  id: string;
  x: number;
  y: number;
  intensity: number;
}

export type DecalKind = 'blood' | 'crater' | 'scorch';

export interface GroundDecal {
  id: string;
  kind: DecalKind;
  x: number;
  y: number;
  radius: number;
  seed: number;
  alpha: number;
  angle?: number;
}

export interface UrbanZone {
  id: string;
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  cover: number;
}

export interface UnitKeyframeOverride {
  x?: number;
  y?: number;
  angle?: number;
  formation?: Formation;
  strength?: number;
  morale?: number;
  cohesion?: number;
  status?: UnitStatus;
  firing?: boolean;
  charging?: boolean;
  targetUnitId?: string | null;
  visible?: boolean;
  fadeOpacity?: number;
  waypoints?: Array<{ x: number; y: number }>;
}

export interface KeyframeBurst {
  kind: 'cannon' | 'volley' | 'charge' | 'blood' | 'canister' | 'bayonet';
  x1: number;
  y1: number;
  x2?: number;
  y2?: number;
  atT?: number;
}

export interface KeyframeDecal {
  kind: DecalKind;
  x: number;
  y: number;
  radius: number;
  alpha?: number;
  angle?: number;
  atT?: number;
}

export interface Keyframe {
  id: string;
  timeLabel: string;
  title: string;
  caption: string;
  duration: number;
  units: Record<string, UnitKeyframeOverride>;
  arrows: BattleArrow[];
  burnSites: BurnSite[];
  portraitVisibility?: Record<string, boolean>;
  flagFactions?: Record<string, FactionId>;
  bursts?: KeyframeBurst[];
  decals?: KeyframeDecal[];
  camera?: { x: number; y: number; zoom: number };
}

export type CampaignId = 'hundred_days' | 'russia_1812';

export type BattleScenarioId = 'waterloo' | 'quatre_bras' | 'ligny' | 'borodino';
export type MapPresetId = BattleScenarioId | 'plains' | 'briefing';

export interface MapLayers {
  contours: boolean;
  labels: boolean;
  grid: boolean;
  rain: boolean;
  blood: boolean;
  smoke: boolean;
  vignette: boolean;
  arrows: boolean;
  portraits: boolean;
  flags: boolean;
}

export interface BattleScene {
  mapPreset: MapPresetId;
  customMapUrl?: string | null;
  title: string;
  subtitle: string;
  units: BattleUnit[];
  arrows: BattleArrow[];
  flags: BattleFlag[];
  portraits: BattlePortrait[];
  labels: BattleLabel[];
  burnSites: BurnSite[];
  decals: GroundDecal[];
  keyframes: Keyframe[];
}

export type ScreenView = 'menu' | 'campaign-select' | 'map-select' | 'game';

export type AppMode = 'simulate' | 'chronicle' | 'oob';

export type ToolId =
  | 'select'
  | 'unit'
  | 'arrow'
  | 'flag'
  | 'portrait'
  | 'label'
  | 'effect'
  | 'pan'
  | 'order';

export type EffectBrush =
  | 'cannon'
  | 'volley'
  | 'blood'
  | 'fire'
  | 'smoke'
  | 'crater'
  | 'dust'
  | 'eraser';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export type SelectionKind = 'unit' | 'arrow' | 'flag' | 'portrait' | 'label';

export interface Selection {
  kind: SelectionKind;
  ids: string[];
}

export interface PlacementConfig {
  faction: FactionId;
  unitType: UnitType;
  formation: Formation;
  scale: UnitScale;
  guns: number;
  unitName: string;
  corps: string;
  division: string;
  arrowStyle: ArrowStyle;
  arrowWidth: number;
  flagStyle: 'standard' | 'pennant';
  portraitPresetId: string;
  portraitImageUrl?: string;
  portraitFrame: PortraitFrameStyle;
  labelText: string;
  labelSize: LabelSize;
  labelTone: LabelTone;
  effectBrush: EffectBrush;
  brushSize: number;
}

export interface AppSettings {
  muted: boolean;
  volume: number;
  defaultSpeed: number;
  showContours: boolean;
  showLabels: boolean;
  showRain: boolean;
  showSmoke: boolean;
  showVignette: boolean;
  shootingDamage: boolean;
}

export type RecordingQuality = 'standard' | 'high' | 'ultra';
export type RecordingResolution = 'native' | '720p' | '1080p';

export interface RecordingSettings {
  quality: RecordingQuality;
  resolution: RecordingResolution;
  fps: 30 | 60;
  showClock: boolean;
}
