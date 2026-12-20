import {
  type BattleArrow,
  type BattlePortrait,
  type BattleUnit,
  type FactionId,
  type UnitKeyframeOverride,
} from '../types/battle';
import { isCavalryType, isDragoonUnit, PORTRAIT_PRESETS } from './factions';

// Shared sleek battalion dimensions matching renderer.ts:
// Infantry line: w=28, h=9.5 | Cavalry line: w=25, h=9 | Square: 16x16 | Column: 15x19
export const BAT_INF_W = 28;
export const BAT_INF_H = 9.5;
export const BAT_CAV_W = 25;
export const BAT_CAV_H = 9;

// Tight inner seams inside each 2x2 brigade cluster (matching the user's reference screenshots)
const INNER_SEAM_X = 2.6;
const INNER_SEAM_Y = 2.6;
// Clear inter-brigade gap between adjacent 2x2 brigade clusters
const OUTER_BRIGADE_GAP_X = 11;
// Distinct reserve gap between front pair of brigades and rear reserve pair
const OUTER_BRIGADE_GAP_Y = 15;

export function makeUnit(
  id: string,
  name: string,
  corps: string,
  division: string,
  faction: FactionId,
  type: BattleUnit['type'],
  x: number,
  y: number,
  angle: number,
  strength: number,
  opts: Partial<BattleUnit> = {}
): BattleUnit {
  return {
    id,
    name,
    corps,
    division,
    faction,
    type,
    formation: 'line',
    scale: 'brigade',
    x: Math.round(x),
    y: Math.round(y),
    angle,
    strength,
    maxStrength: strength,
    morale: opts.morale ?? 92,
    cohesion: opts.cohesion ?? 94,
    status: 'steady',
    visible: true,
    firing: false,
    fadeOpacity: strength <= 0 ? 0 : 1,
    ...opts,
  };
}

export function makeArrow(
  id: string,
  faction: FactionId,
  style: BattleArrow['style'],
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  width = 24,
  label?: string,
  luminous = false
): BattleArrow {
  return {
    id,
    faction,
    style,
    x1,
    y1,
    cx,
    cy,
    x2,
    y2,
    width,
    label,
    opacity: luminous ? 0.9 : 0.8,
    progress: 1,
    luminous: style !== 'retreat' && style !== 'bombardment' ? luminous : false,
  };
}

export function makePresetPortrait(
  id: string,
  presetId: string,
  x: number,
  y: number,
  opts: Partial<BattlePortrait> = {}
): BattlePortrait {
  const p = PORTRAIT_PRESETS.find((item) => item.id === presetId) ?? PORTRAIT_PRESETS[0];
  return {
    id,
    presetId: p.id,
    name: p.name,
    title: p.title,
    faction: p.faction,
    imageUrl: p.imageUrl,
    x,
    y,
    scale: 1,
    frameStyle: 'epic',
    visible: true,
    fadeOpacity: opts.visible === false ? 0 : 1,
    ...opts,
  };
}

/** Computes center offsets for one 4-battalion tight 2x2 brigade cluster relative to brigade center */
function getLocal2x2Offsets(isCav = false, innerGapX = INNER_SEAM_X, innerGapY = INNER_SEAM_Y): Array<[number, number]> {
  const w = isCav ? BAT_CAV_W : BAT_INF_W;
  const h = isCav ? BAT_CAV_H : BAT_INF_H;
  const hx = (w + innerGapX) * 0.5;
  const hy = (h + innerGapY) * 0.5;
  // Order: front-left, front-right, rear-left, rear-right (fy negative = forward)
  return [
    [-hx, -hy],
    [hx, -hy],
    [-hx, hy],
    [hx, hy],
  ];
}

/**
 * Computes exact coordinates for a single 4-battalion tight 2x2 brigade cluster.
 * Ideal for organic village / road / wood deployments (e.g., Young Guard wrapping around Plancenoit).
 */
export function brigadeCluster(
  prefix: string,
  startIdx: number,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    isCav?: boolean;
    innerGapX?: number;
    innerGapY?: number;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const { isCav = false, innerGapX = INNER_SEAM_X, innerGapY = INNER_SEAM_Y, ...unitOpts } = opts;
  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;
  const offsets = getLocal2x2Offsets(isCav, innerGapX, innerGapY);
  const out: Record<string, UnitKeyframeOverride> = {};

  offsets.forEach(([rx, fy], j) => {
    out[`${prefix}-${startIdx + j}`] = {
      x: Math.round(cx + rightX * rx - cosF * fy),
      y: Math.round(cy + rightY * rx - sinF * fy),
      angle: Number(angle.toFixed(3)),
      ...unitOpts,
    };
  });
  return out;
}

/**
 * Classic Epic History TV 16-battalion division (exact match to reference screenshot 1):
 * 4 brigades × 4 battalions = 16 sleek thin horizontal blocks grouped as
 * TWO lines of TWO tight 2x2 brigade clusters:
 *   - Front line: Brigade 1 (idx 1..4) left  |  gap  |  Brigade 2 (idx 5..8) right
 *   - Rear line:  Brigade 3 (idx 9..12) left |  gap  |  Brigade 4 (idx 13..16) right
 */
export function battalion4x4(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    isCav?: boolean;
    brigadeGapX?: number;
    brigadeGapY?: number;
    innerGapX?: number;
    innerGapY?: number;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const {
    isCav = false,
    brigadeGapX = OUTER_BRIGADE_GAP_X,
    brigadeGapY = OUTER_BRIGADE_GAP_Y,
    innerGapX = INNER_SEAM_X,
    innerGapY = INNER_SEAM_Y,
    ...unitOpts
  } = opts;
  const w = isCav ? BAT_CAV_W : BAT_INF_W;
  const h = isCav ? BAT_CAV_H : BAT_INF_H;
  const bW = w * 2 + innerGapX;
  const bH = h * 2 + innerGapY;

  const offX = (bW + brigadeGapX) * 0.5;
  const offY = (bH + brigadeGapY) * 0.5;

  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;

  // Front-left, front-right, rear-left, rear-right brigade cluster centers
  const clusters: Array<[number, number, number]> = [
    [1, -offX, -offY],
    [5, offX, -offY],
    [9, -offX, offY],
    [13, offX, offY],
  ];

  const out: Record<string, UnitKeyframeOverride> = {};
  for (const [startIdx, rx, fy] of clusters) {
    const bcx = cx + rightX * rx - cosF * fy;
    const bcy = cy + rightY * rx - sinF * fy;
    Object.assign(
      out,
      brigadeCluster(prefix, startIdx, bcx, bcy, angle, {
        isCav,
        innerGapX,
        innerGapY,
        ...unitOpts,
      })
    );
  }
  return out;
}

/**
 * Deployed curved battleline (exact match to reference screenshot 2):
 * Keeps each 4-battalion brigade together as a tight 2x2 double-ranked pair,
 * strung end-to-end along a ridge or road with natural curve & slight brigade-to-brigade seams.
 */
export function battalionArc(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    isCav?: boolean;
    brigadeGap?: number;
    curve?: number;
    skew?: number;
    turnCurve?: number;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const {
    isCav = false,
    brigadeGap = 9.5,
    curve = 14,
    skew = 0,
    turnCurve = 0.08,
    ...unitOpts
  } = opts;
  const w = isCav ? BAT_CAV_W : BAT_INF_W;
  const bW = w * 2 + INNER_SEAM_X;
  const step = bW + brigadeGap;

  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;
  const slots = [-1.5, -0.5, 0.5, 1.5];

  const out: Record<string, UnitKeyframeOverride> = {};
  slots.forEach((slot, bIdx) => {
    const rx = slot * step;
    const norm = slot / 1.5; // -1 .. +1
    const fwd = curve * (1 - 2 * norm * norm) * 0.52 + skew * norm;
    const localAngle = angle + Math.sign(slot) * Math.abs(norm) * turnCurve * (curve >= 0 ? 1 : -1);
    const bcx = cx + rightX * rx + cosF * fwd;
    const bcy = cy + rightY * rx + sinF * fwd;
    Object.assign(
      out,
      brigadeCluster(prefix, bIdx * 4 + 1, bcx, bcy, localAngle, {
        isCav,
        formation: 'line',
        ...unitOpts,
      })
    );
  });
  return out;
}

/**
 * Staggered organic deployment of 4 tight 2x2 brigade clusters:
 * 2 forward brigades slightly angled, 2 rear support brigades offset in echelon.
 * Great for rough ground, woodlines, village outskirts, and cavalry reserves.
 */
export function battalionStaggered(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    isCav?: boolean;
    spreadX?: number;
    depth?: number;
    rearShift?: number;
    angleJitter?: number;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const {
    isCav = false,
    spreadX = 82,
    depth = 44,
    rearShift = 18,
    angleJitter = 0.06,
    ...unitOpts
  } = opts;
  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;

  const clusters: Array<[number, number, number, number]> = [
    [1, -spreadX * 0.52, -depth * 0.45, -angleJitter * 0.6],
    [5, spreadX * 0.52, -depth * 0.4, angleJitter * 0.6],
    [9, -spreadX * 0.52 - rearShift, depth * 0.55, -angleJitter],
    [13, spreadX * 0.52 + rearShift, depth * 0.5, angleJitter],
  ];

  const out: Record<string, UnitKeyframeOverride> = {};
  for (const [startIdx, rx, fy, aOff] of clusters) {
    const bcx = cx + rightX * rx - cosF * fy;
    const bcy = cy + rightY * rx - sinF * fy;
    Object.assign(
      out,
      brigadeCluster(prefix, startIdx, bcx, bcy, angle + aOff, {
        isCav,
        formation: 'line',
        ...unitOpts,
      })
    );
  }
  return out;
}

/**
 * 4 paired attack/march column brigades (16 battalions in tight 2x2 column clusters).
 * Column battalion dimensions: w=15, h=19.
 */
export function battalionColumns(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    brigadeGap?: number;
    echelon?: number;
    twoByTwo?: boolean;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const { brigadeGap = 16, echelon = 10, twoByTwo = false, ...unitOpts } = opts;
  const colW = 15;
  const colH = 19;
  const innerX = 2.8;
  const innerY = 3.2;
  const hx = (colW + innerX) * 0.5;
  const hy = (colH + innerY) * 0.5;
  const local: Array<[number, number]> = [
    [-hx, -hy],
    [hx, -hy],
    [-hx, hy],
    [hx, hy],
  ];

  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;
  const bW = colW * 2 + innerX;
  const bH = colH * 2 + innerY;

  const out: Record<string, UnitKeyframeOverride> = {};
  if (twoByTwo) {
    const ox = (bW + brigadeGap) * 0.5;
    const oy = (bH + 14) * 0.5;
    const centers: Array<[number, number, number]> = [
      [1, -ox, -oy],
      [5, ox, -oy],
      [9, -ox, oy],
      [13, ox, oy],
    ];
    for (const [startIdx, rx, fy] of centers) {
      const bcx = cx + rightX * rx - cosF * fy;
      const bcy = cy + rightY * rx - sinF * fy;
      local.forEach(([lrx, lfy], j) => {
        out[`${prefix}-${startIdx + j}`] = {
          x: Math.round(bcx + rightX * lrx - cosF * lfy),
          y: Math.round(bcy + rightY * lrx - sinF * lfy),
          angle: Number(angle.toFixed(3)),
          formation: 'column',
          ...unitOpts,
        };
      });
    }
    return out;
  }

  const step = bW + brigadeGap;
  const slots = [-1.5, -0.5, 0.5, 1.5];
  slots.forEach((slot, bIdx) => {
    const rx = slot * step;
    const fy = -slot * echelon;
    const bcx = cx + rightX * rx + cosF * fy;
    const bcy = cy + rightY * rx + sinF * fy;
    local.forEach(([lrx, lfy], j) => {
      out[`${prefix}-${bIdx * 4 + 1 + j}`] = {
        x: Math.round(bcx + rightX * lrx - cosF * lfy),
        y: Math.round(bcy + rightY * lrx - sinF * lfy),
        angle: Number(angle.toFixed(3)),
        formation: 'column',
        ...unitOpts,
      };
    });
  });
  return out;
}

/**
 * 16 hollow infantry squares arranged in 4 mutually-supporting checkerboard brigade diamonds
 * (each square ~16x16px with clean clearance so zero squares overlap).
 */
export function battalionSquares(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    spanX?: number;
    depth?: number;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const { spanX = 56, depth = 46, ...unitOpts } = opts;
  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;

  const subStepX = 24;
  const subStepY = 23;
  // Tight staggered 4-square checkerboard per brigade
  const localSq: Array<[number, number]> = [
    [-subStepX * 0.65, -subStepY * 0.5],
    [subStepX * 0.55, -subStepY * 0.5],
    [-subStepX * 0.35, subStepY * 0.5],
    [subStepX * 0.85, subStepY * 0.5],
  ];

  const clusters: Array<[number, number, number]> = [
    [1, -spanX * 0.62, -depth * 0.52],
    [5, spanX * 0.62, -depth * 0.52],
    [9, -spanX * 0.42, depth * 0.58],
    [13, spanX * 0.82, depth * 0.58],
  ];

  const out: Record<string, UnitKeyframeOverride> = {};
  for (const [startIdx, rx, fy] of clusters) {
    const bcx = cx + rightX * rx - cosF * fy;
    const bcy = cy + rightY * rx - sinF * fy;
    localSq.forEach(([lrx, lfy], j) => {
      out[`${prefix}-${startIdx + j}`] = {
        x: Math.round(bcx + rightX * lrx - cosF * lfy),
        y: Math.round(bcy + rightY * lrx - sinF * lfy),
        angle,
        formation: 'square',
        ...unitOpts,
      };
    });
  }
  return out;
}

/**
 * Forms ONE large hollow square from 4 battalion-sized blocks (each block forms one side facing outward).
 * Visually matches historical Napoleonic grand squares when 4 battalions close ranks against cavalry.
 */
export function brigadeBigSquare(
  prefix: string,
  startIdx: number,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    sideRadius?: number;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const { sideRadius = 18.5, ...unitOpts } = opts;
  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;
  // 4 outward-facing sides: front, right, rear, left
  const sides: Array<{ fwd: number; right: number; rot: number }> = [
    { fwd: sideRadius, right: 0, rot: 0 },
    { fwd: 0, right: sideRadius, rot: Math.PI / 2 },
    { fwd: -sideRadius, right: 0, rot: Math.PI },
    { fwd: 0, right: -sideRadius, rot: -Math.PI / 2 },
  ];
  const out: Record<string, UnitKeyframeOverride> = {};
  sides.forEach((s, j) => {
    out[`${prefix}-${startIdx + j}`] = {
      x: Math.round(cx + cosF * s.fwd + rightX * s.right),
      y: Math.round(cy + sinF * s.fwd + rightY * s.right),
      angle: Number((angle + s.rot).toFixed(3)),
      formation: 'line',
      ...unitOpts,
    };
  });
  return out;
}

/**
 * Deploys a 16-battalion division as 4 BIG hollow squares (each composed of 4 battalions on its 4 sides),
 * arranged in a staggered checkerboard or curved arc with generous alleys for cavalry to ride between.
 */
export function battalionBigSquares(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    spanX?: number;
    depth?: number;
    sideRadius?: number;
    arc?: boolean;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const { spanX = 112, depth = 86, sideRadius = 18.5, arc = false, ...unitOpts } = opts;
  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;

  const centers: Array<[number, number, number, number]> = arc
    ? [
        [1, -spanX * 1.12, -depth * 0.1, 0.16],
        [5, -spanX * 0.38, -depth * 0.32, 0.06],
        [9, spanX * 0.38, -depth * 0.32, -0.06],
        [13, spanX * 1.12, -depth * 0.1, -0.16],
      ]
    : [
        [1, -spanX * 0.56, -depth * 0.52, 0.08],
        [5, spanX * 0.56, -depth * 0.46, -0.06],
        [9, -spanX * 0.38, depth * 0.58, -0.05],
        [13, spanX * 0.72, depth * 0.54, 0.09],
      ];

  const out: Record<string, UnitKeyframeOverride> = {};
  for (const [startIdx, rx, fy, rot] of centers) {
    const bcx = cx + rightX * rx - cosF * fy;
    const bcy = cy + rightY * rx - sinF * fy;
    Object.assign(
      out,
      brigadeBigSquare(prefix, startIdx, bcx, bcy, angle + rot, {
        sideRadius,
        ...unitOpts,
      })
    );
  }
  return out;
}

/**
 * Generates a full 16-battalion division (4 brigades × 4 battalions)
 * laid out initially as two lines of two tight 2x2 brigade clusters (screenshot 1).
 */
export function make16BattalionDivision(
  prefix: string,
  corps: string,
  division: string,
  faction: FactionId,
  type: BattleUnit['type'],
  cx: number,
  cy: number,
  angle: number,
  brigadeLabels: [string, string, string, string],
  totalStrength: number,
  opts: Partial<BattleUnit> & {
    brigadeTypes?: [BattleUnit['type'], BattleUnit['type'], BattleUnit['type'], BattleUnit['type']];
    brigadeGapX?: number;
    brigadeGapY?: number;
    innerGapX?: number;
    innerGapY?: number;
  } = {}
): BattleUnit[] {
  const { brigadeTypes, brigadeGapX, brigadeGapY, innerGapX, innerGapY, ...unitOpts } = opts;
  const isCav = isCavalryType(type) || (brigadeTypes ? brigadeTypes.every((t) => isCavalryType(t)) : false);
  const perBat = Math.max(80, Math.round(totalStrength / 16));
  const layout = battalion4x4(prefix, cx, cy, angle, {
    isCav,
    brigadeGapX,
    brigadeGapY,
    innerGapX,
    innerGapY,
  });

  const units: BattleUnit[] = [];
  for (let i = 0; i < 16; i++) {
    const bIdx = Math.floor(i / 4); // 0=front-left, 1=front-right, 2=rear-left, 3=rear-right
    const inBrigade = (i % 4) + 1;
    const id = `${prefix}-${i + 1}`;
    const pos = layout[id];
    const bType = brigadeTypes ? brigadeTypes[bIdx] : type;
    const variance = 1 + (((i * 7) % 5) - 2) * 0.03;
    const batStr = Math.round(perBat * variance);
    units.push(
      makeUnit(
        id,
        `${brigadeLabels[bIdx]} · ${inBrigade}${inBrigade === 1 ? 'st' : inBrigade === 2 ? 'nd' : inBrigade === 3 ? 'rd' : 'th'} Bn`,
        corps,
        division,
        faction,
        bType,
        pos.x ?? cx,
        pos.y ?? cy,
        pos.angle ?? angle,
        batStr,
        { scale: 'battalion', ...unitOpts }
      )
    );
  }
  return units;
}

/** Applies casualties/morale/cohesion across a 16-battalion division, biasing heavier hits onto front two brigades (idx 0..7) */
export function applyDamageToDivision(
  prefix: string,
  baseStrengthPerBat: number,
  ratioRemaining: number,
  morale: number,
  cohesion: number,
  status: BattleUnit['status'] = 'engaged'
): Record<string, UnitKeyframeOverride> {
  const out: Record<string, UnitKeyframeOverride> = {};
  for (let i = 0; i < 16; i++) {
    const isFront = i < 8; // Front two brigades (1..4 and 5..8) absorb heavier fire
    const localRatio = Math.max(
      0.08,
      Math.min(1, ratioRemaining + (isFront ? -0.14 : 0.14) + ((i % 3) - 1) * 0.035)
    );
    out[`${prefix}-${i + 1}`] = {
      strength: Math.round(baseStrengthPerBat * localRatio),
      morale: Math.max(12, Math.min(100, Math.round(morale + (isFront ? -8 : 6)))),
      cohesion: Math.max(10, Math.min(100, Math.round(cohesion + (isFront ? -10 : 7)))),
      status,
    };
  }
  return out;
}

/** Deep-merges unit override layers per unit ID so damage overrides never wipe position, angle, formation, or firing state. */
export function mergeUnitLayers(
  ...layers: Array<Record<string, UnitKeyframeOverride>>
): Record<string, UnitKeyframeOverride> {
  const out: Record<string, UnitKeyframeOverride> = {};
  for (const layer of layers) {
    for (const [id, ov] of Object.entries(layer)) {
      out[id] = out[id] ? { ...out[id], ...ov } : { ...ov };
    }
  }
  return out;
}

/** Ensures non-dragoon cavalry and out-of-range non-artillery units never have firing: true in Chronicle keyframes. */
export function sanitizeChronicleKeyframes<T extends { units: Record<string, UnitKeyframeOverride> }>(
  units: BattleUnit[],
  keyframes: T[]
): T[] {
  const unitMap = new Map(units.map((u) => [u.id, u]));
  const nonDragoonCav = new Set(
    units.filter((u) => isCavalryType(u.type) && !isDragoonUnit(u)).map((u) => u.id)
  );
  const state = new Map<string, { x: number; y: number; visible: boolean; strength: number; faction: FactionId; type: BattleUnit['type']; firing: boolean }>();
  for (const u of units) {
    state.set(u.id, {
      x: u.x,
      y: u.y,
      visible: u.visible !== false,
      strength: u.strength,
      faction: u.faction,
      type: u.type,
      firing: Boolean(u.firing),
    });
  }

  return keyframes.map((kf) => {
    // Advance cumulative snapshot state for this keyframe
    for (const [id, ov] of Object.entries(kf.units)) {
      const cur = state.get(id);
      if (!cur) continue;
      if (ov.x !== undefined) cur.x = ov.x;
      if (ov.y !== undefined) cur.y = ov.y;
      if (ov.visible !== undefined) cur.visible = ov.visible !== false;
      if (ov.strength !== undefined) cur.strength = ov.strength;
      if (ov.firing !== undefined) cur.firing = Boolean(ov.firing);
    }

    const active = Array.from(state.entries()).filter(
      ([, s]) => s.visible && s.strength > 0 && s.type !== 'hq'
    );
    let changed = false;
    const nextUnits: Record<string, UnitKeyframeOverride> = { ...kf.units };

    for (const [id, s] of active) {
      if (!s.firing) continue;
      const isCavBlocked = nonDragoonCav.has(id);
      let outOfRange = false;
      if (!isCavBlocked && s.type !== 'artillery') {
        const isFr = s.faction === 'france';
        let bestD = Infinity;
        for (let i = 0; i < active.length; i++) {
          const e = active[i][1];
          if ((e.faction === 'france') === isFr) continue;
          const d = Math.hypot(e.x - s.x, e.y - s.y);
          if (d < bestD) bestD = d;
        }
        if (bestD > 310) outOfRange = true;
      }
      if (isCavBlocked || outOfRange) {
        const orig = unitMap.get(id);
        if (orig) {
          s.firing = false;
          nextUnits[id] = { ...(nextUnits[id] ?? {}), firing: false };
          changed = true;
        }
      }
    }

    return changed ? { ...kf, units: nextUnits } : kf;
  });
}

/**
 * Stretched battleline using 2 battalions side-by-side (instead of 2-on-top / 2-on-bottom stacks).
 * By default deploys 2 wide horizontal ranks (8 battalions wide × 2 lines) with clean brigade seams;
 * set `singleRank: true` to deploy all 16 battalions stretched in pairs side-by-side across one ridge.
 */
export function battalionWideLine(
  prefix: string,
  cx: number,
  cy: number,
  angle: number,
  opts: Partial<BattleUnit> & {
    isCav?: boolean;
    brigadeGap?: number;
    rowGap?: number;
    curve?: number;
    singleRank?: boolean;
    rearFiring?: boolean;
  } = {}
): Record<string, UnitKeyframeOverride> {
  const {
    isCav = false,
    brigadeGap = 12,
    rowGap = 18,
    curve = 10,
    singleRank = false,
    rearFiring = false,
    firing,
    ...unitOpts
  } = opts;
  const w = isCav ? BAT_CAV_W : BAT_INF_W;
  const h = isCav ? BAT_CAV_H : BAT_INF_H;
  const innerX = 2.4;
  const cosF = Math.cos(angle);
  const sinF = Math.sin(angle);
  const rightX = -sinF;
  const rightY = cosF;
  const out: Record<string, UnitKeyframeOverride> = {};

  if (singleRank) {
    // 8 pairs of 2 battalions side-by-side stretched along one curved ridge line
    const step = w + innerX;
    for (let i = 0; i < 16; i++) {
      const bIdx = Math.floor(i / 2); // 0..7
      const rx = (i - 7.5) * step + (bIdx - 3.5) * (brigadeGap * 0.45);
      const norm = (i - 7.5) / 7.5;
      const fwd = curve * (1 - norm * norm) * 0.5;
      const localAngle = angle + Math.sign(norm) * Math.abs(norm) * 0.05 * (curve >= 0 ? 1 : -1);
      out[`${prefix}-${i + 1}`] = {
        x: Math.round(cx + rightX * rx + cosF * fwd),
        y: Math.round(cy + rightY * rx + sinF * fwd),
        angle: Number(localAngle.toFixed(3)),
        formation: 'line',
        ...(firing !== undefined ? { firing } : {}),
        ...unitOpts,
      };
    }
    return out;
  }

  // Two wide stretched lines: each brigade deploys 2 battalions side-by-side on the front row
  // (idx 1,2, 5,6 in front-left/right; 3,4, 7,8 continuing flank) and rear reserve pairs behind
  const pairW = w * 2 + innerX;
  const pairStep = pairW + brigadeGap;
  const rows: Array<{ indices: number[]; fy: number; canFire: boolean }> = [
    { indices: [1, 2, 3, 4, 5, 6, 7, 8], fy: -(h + rowGap) * 0.5, canFire: true },
    { indices: [9, 10, 11, 12, 13, 14, 15, 16], fy: (h + rowGap) * 0.5, canFire: rearFiring },
  ];
  for (const row of rows) {
    row.indices.forEach((bnIdx, posIdx) => {
      const pairIdx = Math.floor(posIdx / 2); // 0..3
      const inPair = posIdx % 2; // 0 or 1
      const rx = (pairIdx - 1.5) * pairStep + (inPair - 0.5) * (w + innerX);
      const norm = (pairIdx - 1.5) / 1.5;
      const fwd = curve * (1 - norm * norm) * 0.5 - row.fy;
      const localAngle = angle + Math.sign(norm) * Math.abs(norm) * 0.045 * (curve >= 0 ? 1 : -1);
      out[`${prefix}-${bnIdx}`] = {
        x: Math.round(cx + rightX * rx + cosF * fwd),
        y: Math.round(cy + rightY * rx + sinF * fwd),
        angle: Number(localAngle.toFixed(3)),
        formation: 'line',
        ...(firing !== undefined ? { firing: row.canFire ? firing : false } : {}),
        ...unitOpts,
      };
    });
  }
  return out;
}


