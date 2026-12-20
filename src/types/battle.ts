export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1500;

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
  /** Primary glossy top-half color (Epic History TV unit block) */
  colorLight: string;
  /** Primary glossy bottom-half color */
  colorDark: string;
  /** Bright rim/highlight along top edge */
  colorHighlight: string;
  /** Dark outline around the block */
  colorBorder: string;
  /** Arrow fill tint */
  arrowColor: string;
  /** Accent trim for guard/HQ */
  trimColor: string;
  /** Swatch hex for UI */
  swatch: string;
}

export type UnitType =
  | 'infantry'
  | 'guard'
  | 'cavalry'
  | 'artillery'
  | 'skirmisher'
  | 'hq';

export type Formation = 'line' | 'column' | 'square';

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
  faction: FactionId;
  type: UnitType;
  formation: Formation;
  scale: UnitScale;
  /** World coordinates */
  x: number;
  y: number;
  /** Facing angle in radians (0 = east, -PI/2 = north, PI/2 = south) */
  angle: number;
  /** Current men (or guns for artillery) */
  strength: number;
  maxStrength: number;
  /** 0..100 */
  morale: number;
  status: UnitStatus;
  /** Number of rendered miniature cannons for artillery */
  guns?: number;
  /** Continuously fire volleys/salvos in Map or Chronicle mode */
  firing?: boolean;
  /** Optional visibility (e.g. Prussians arriving later) */
  visible?: boolean;
  /** Optional march order destination for Simulate mode */
  targetX?: number | null;
  targetY?: number | null;
  /** Internal cooldown used during simulation / firing (seconds) */
  fireCooldown?: number;
  /** Brief muzzle highlight timer (0..1) */
  flashTimer?: number;
}

export type ArrowStyle = 'advance' | 'charge' | 'retreat' | 'bombardment';

export interface BattleArrow {
  id: string;
  faction: FactionId;
  style: ArrowStyle;
  x1: number;
  y1: number;
  /** Quadratic Bezier control point */
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  width: number;
  label?: string;
  opacity?: number;
  /** Draw progress 0..1 (animated in Chronicle mode) */
  progress?: number;
}

export interface BattleFlag {
  id: string;
  faction: FactionId;
  x: number;
  y: number;
  scale: number;
  label?: string;
  style: 'standard' | 'pennant';
}

export type PortraitFrameStyle = 'epic' | 'plaque' | 'medallion' | 'banner';

export interface PortraitPreset {
  id: string;
  name: string;
  title: string;
  faction: FactionId;
  imageUrl?: string;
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
  /** Optional leader line target in world coordinates */
  anchorX?: number | null;
  anchorY?: number | null;
  visible?: boolean;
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
  intensity: number; // 0.5..2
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
}

export interface UnitKeyframeOverride {
  x?: number;
  y?: number;
  angle?: number;
  formation?: Formation;
  strength?: number;
  status?: UnitStatus;
  firing?: boolean;
  visible?: boolean;
}

export interface Keyframe {
  id: string;
  timeLabel: string;
  title: string;
  caption: string;
  duration: number; // seconds to hold/transition from previous
  units: Record<string, UnitKeyframeOverride>;
  arrows: BattleArrow[];
  burnSites: BurnSite[];
  portraitVisibility?: Record<string, boolean>;
  flagFactions?: Record<string, FactionId>;
  /** Burst effects played when entering this phase */
  bursts?: Array<{
    kind: 'cannon' | 'volley';
    x1: number;
    y1: number;
    x2?: number;
    y2?: number;
  }>;
}

export type MapPresetId = 'waterloo' | 'plains' | 'briefing';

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

export type AppMode = 'map' | 'simulate' | 'chronicle' | 'oob';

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
  /** World point at center of viewport */
  x: number;
  y: number;
  /** Zoom factor (1 = 1 world pixel per CSS pixel) */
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
  arrowStyle: ArrowStyle;
  arrowWidth: number;
  flagStyle: 'standard' | 'pennant';
  portraitPresetId: string;
  portraitFrame: PortraitFrameStyle;
  labelText: string;
  labelSize: LabelSize;
  labelTone: LabelTone;
  effectBrush: EffectBrush;
  brushSize: number;
}
