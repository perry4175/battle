import { FACTIONS } from '../data/factions';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BattleScene,
  type BattleUnit,
  type FactionId,
  type GroundDecal,
  type Keyframe,
  type MapPresetId,
} from '../types/battle';
import { battleAudio } from './audio';
import type { EffectsEngine } from './effects';
import { fireUnitWeapons } from './renderer';
import { getElevation } from './terrain';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function areHostile(a: FactionId, b: FactionId): boolean {
  const ca = FACTIONS[a].coalition;
  const cb = FACTIONS[b].coalition;
  return ca !== 'neutral' && cb !== 'neutral' && ca !== cb;
}

function getUnitSpeed(u: BattleUnit): number {
  if (u.formation === 'square') return 11;
  switch (u.type) {
    case 'cavalry':
      return u.status === 'routing' ? 76 : 58;
    case 'artillery':
      return 16;
    case 'skirmisher':
      return 34;
    case 'hq':
      return 42;
    default:
      return u.formation === 'column' ? 30 : 23;
  }
}

function getUnitRange(u: BattleUnit): number {
  switch (u.type) {
    case 'artillery':
      return 460;
    case 'skirmisher':
      return 195;
    case 'infantry':
    case 'guard':
      return 135;
    case 'cavalry':
      return 52;
    case 'hq':
      return 0;
  }
}

/**
 * Steps live ambient continuous firing (in Map & Chronicle modes)
 * and decays flash timers smoothly.
 */
export interface UnitFireTimer {
  cooldown: number;
  flash: number;
}

export function stepAmbientFiring(
  units: BattleUnit[],
  dt: number,
  effects: EffectsEngine,
  allowSound: boolean,
  timers?: Map<string, UnitFireTimer>
): void {
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const entry = timers
      ? timers.get(u.id) ?? { cooldown: 0.4 + Math.random() * 1.8, flash: 0 }
      : null;

    if (entry) {
      entry.flash = Math.max(0, entry.flash - dt * 5.2);
      u.flashTimer = entry.flash;
    } else if ((u.flashTimer ?? 0) > 0) {
      u.flashTimer = Math.max(0, (u.flashTimer ?? 0) - dt * 5.2);
    }

    if (!u.firing || u.visible === false || u.status === 'destroyed') {
      if (timers && entry) timers.set(u.id, entry);
      continue;
    }

    const nextCd = (entry ? entry.cooldown : u.fireCooldown ?? Math.random() * 1.4) - dt;
    if (nextCd <= 0) {
      const reset =
        u.type === 'artillery'
          ? 2.2 + Math.random() * 2.1
          : 1.5 + Math.random() * 1.8;
      if (entry) {
        entry.cooldown = reset;
        entry.flash = 0.85;
      } else {
        u.fireCooldown = reset;
      }
      fireUnitWeapons(
        u,
        effects,
        undefined,
        undefined,
        allowSound
          ? (kind) =>
              kind === 'cannon'
                ? battleAudio.playCannon(0.55)
                : battleAudio.playMusketVolley(5)
          : undefined
      );
    } else if (entry) {
      entry.cooldown = nextCd;
    } else {
      u.fireCooldown = nextCd;
    }

    if (timers && entry) timers.set(u.id, entry);
  }
}

/**
 * Steps live tactical combat simulation (movement, range engagement,
 * musket volleys, arcing artillery, cavalry charges vs. squares,
 * morale/routing, and automatic battle-scar blood & craters).
 */
export function stepCombatSimulation(
  units: BattleUnit[],
  dt: number,
  preset: MapPresetId,
  effects: EffectsEngine,
  autoAdvance: boolean,
  onAddDecal: (decal: GroundDecal) => void
): boolean {
  let changed = false;

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.visible === false || u.status === 'destroyed') continue;
    if ((u.flashTimer ?? 0) > 0) {
      u.flashTimer = Math.max(0, (u.flashTimer ?? 0) - dt * 5);
    }

    // Find nearest hostile unit
    let nearest: BattleUnit | null = null;
    let nearestDist = Infinity;
    for (let j = 0; j < units.length; j++) {
      if (i === j) continue;
      const other = units[j];
      if (
        other.visible === false ||
        other.status === 'destroyed' ||
        other.status === 'routing'
      ) {
        continue;
      }
      if (!areHostile(u.faction, other.faction)) continue;
      const d = Math.hypot(other.x - u.x, other.y - u.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = other;
      }
    }

    // Routing units flee away from nearest enemy
    if (u.status === 'routing' && nearest) {
      const fleeAngle = Math.atan2(u.y - nearest.y, u.x - nearest.x);
      u.angle = lerpAngle(u.angle, fleeAngle, Math.min(1, dt * 3.5));
      const spd = getUnitSpeed(u) * 1.15;
      u.x = Math.max(40, Math.min(WORLD_WIDTH - 40, u.x + Math.cos(fleeAngle) * spd * dt));
      u.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, u.y + Math.sin(fleeAngle) * spd * dt));
      u.firing = false;
      changed = true;
      continue;
    }

    const range = getUnitRange(u);
    const hasOrder =
      u.targetX !== null &&
      u.targetX !== undefined &&
      u.targetY !== null &&
      u.targetY !== undefined;

    // Movement toward explicit march order OR auto-advance
    let moveX: number | null = hasOrder ? (u.targetX as number) : null;
    let moveY: number | null = hasOrder ? (u.targetY as number) : null;

    if (!hasOrder && autoAdvance && nearest && u.type !== 'hq') {
      const stopDist = u.type === 'artillery' ? 320 : u.type === 'cavalry' ? 28 : range * 0.78;
      if (nearestDist > stopDist) {
        moveX = nearest.x;
        moveY = nearest.y;
      }
    }

    // Cavalry opportunistic charge when nearby
    if (
      !hasOrder &&
      u.type === 'cavalry' &&
      nearest &&
      nearestDist < 190 &&
      nearestDist > 30
    ) {
      moveX = nearest.x;
      moveY = nearest.y;
    }

    if (moveX !== null && moveY !== null) {
      const dx = moveX - u.x;
      const dy = moveY - u.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const desiredAngle = Math.atan2(dy, dx);
        u.angle = lerpAngle(u.angle, desiredAngle, Math.min(1, dt * 3));
        const elevNow = getElevation(u.x, u.y, preset);
        const elevAhead = getElevation(u.x + Math.cos(desiredAngle) * 18, u.y + Math.sin(desiredAngle) * 18, preset);
        const slopePenalty = elevAhead > elevNow ? Math.max(0.65, 1 - (elevAhead - elevNow) * 4) : 1.08;
        const spd = getUnitSpeed(u) * slopePenalty;
        u.x += (dx / dist) * Math.min(dist, spd * dt);
        u.y += (dy / dist) * Math.min(dist, spd * dt);
        if (u.type === 'cavalry' && Math.random() < dt * 7) {
          effects.spawnDust(u.x, u.y, 16);
        }
        changed = true;
      } else if (hasOrder) {
        u.targetX = null;
        u.targetY = null;
      }
    }

    // Gentle separation between overlapping units
    for (let j = i + 1; j < units.length; j++) {
      const other = units[j];
      if (other.visible === false || other.status === 'destroyed') continue;
      const dx = other.x - u.x;
      const dy = other.y - u.y;
      const d = Math.hypot(dx, dy);
      const minSep = u.type === 'cavalry' || other.type === 'cavalry' ? 28 : 34;
      if (d > 0.1 && d < minSep) {
        const push = (minSep - d) * 0.5 * dt * 2.5;
        const nx = dx / d;
        const ny = dy / d;
        u.x -= nx * push;
        u.y -= ny * push;
        other.x += nx * push;
        other.y += ny * push;
      }
    }

    // Combat engagement
    if (nearest && nearestDist <= range && range > 0) {
      if (u.status === 'steady') u.status = 'engaged';
      const targetAngle = Math.atan2(nearest.y - u.y, nearest.x - u.x);
      if (!hasOrder || nearestDist < range * 0.65) {
        u.angle = lerpAngle(u.angle, targetAngle, Math.min(1, dt * 3.8));
      }

      u.fireCooldown = (u.fireCooldown ?? Math.random() * 0.8) - dt;
      if (u.fireCooldown <= 0) {
        const elevBonus = 1 + (getElevation(u.x, u.y, preset) - getElevation(nearest.x, nearest.y, preset)) * 1.4;
        const strengthFactor = Math.max(0.25, u.strength / Math.max(1, u.maxStrength));

        if (u.type === 'cavalry') {
          u.fireCooldown = 1.1 + Math.random() * 0.4;
          // Waterloo mechanic: infantry squares devastate charging cavalry!
          const hitsSquare =
            (nearest.type === 'infantry' || nearest.type === 'guard') &&
            nearest.formation === 'square';
          const dmg = hitsSquare
            ? Math.round(55 * strengthFactor)
            : Math.round((nearest.type === 'artillery' ? 45 : 220) * strengthFactor * elevBonus);
          nearest.strength = Math.max(0, nearest.strength - dmg);
          nearest.morale = Math.max(0, nearest.morale - (hitsSquare ? 2 : 11));
          if (hitsSquare) {
            u.strength = Math.max(0, u.strength - 165);
            u.morale = Math.max(0, u.morale - 12);
          }
          effects.spawnDust((u.x + nearest.x) / 2, (u.y + nearest.y) / 2, 22);
          onAddDecal({
            id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: 'blood',
            x: nearest.x + (Math.random() - 0.5) * 26,
            y: nearest.y + (Math.random() - 0.5) * 20,
            radius: 10 + Math.random() * 9,
            seed: Math.floor(Math.random() * 1e9),
            alpha: 0.72,
          });
          changed = true;
        } else {
          u.fireCooldown =
            u.type === 'artillery'
              ? 2.4 + Math.random() * 1.2
              : 1.7 + Math.random() * 0.9;
          const baseDmg =
            u.type === 'artillery'
              ? (nearest.formation === 'column' || nearest.formation === 'square' ? 190 : 120)
              : u.type === 'guard'
                ? 210
                : u.type === 'skirmisher'
                  ? 85
                  : u.formation === 'line'
                    ? 165
                    : 115;
          const dmg = Math.round(baseDmg * strengthFactor * elevBonus * (0.85 + Math.random() * 0.3));
          const tgt = nearest;
          const onImpact = (ix: number, iy: number) => {
            battleAudio.playImpact();
            onAddDecal({
              id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'crater',
              x: ix,
              y: iy,
              radius: 9 + Math.random() * 7,
              seed: Math.floor(Math.random() * 1e9),
              alpha: 0.65,
            });
            if (Math.random() < 0.75) {
              onAddDecal({
                id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                kind: 'blood',
                x: ix + (Math.random() - 0.5) * 18,
                y: iy + (Math.random() - 0.5) * 18,
                radius: 8 + Math.random() * 7,
                seed: Math.floor(Math.random() * 1e9),
                alpha: 0.62,
              });
            }
          };

          fireUnitWeapons(
            u,
            effects,
            { x: tgt.x, y: tgt.y },
            u.type === 'artillery' ? onImpact : undefined,
            (kind) =>
              kind === 'cannon'
                ? battleAudio.playCannon(0.7)
                : battleAudio.playMusketVolley(7)
          );

          tgt.strength = Math.max(0, tgt.strength - dmg);
          tgt.morale = Math.max(
            0,
            tgt.morale - (u.type === 'artillery' ? 4.5 : 5.5) * (tgt.type === 'guard' ? 0.6 : 1)
          );

          if (u.type !== 'artillery' && Math.random() < 0.7) {
            onAddDecal({
              id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'blood',
              x: tgt.x + (Math.random() - 0.5) * 32,
              y: tgt.y + (Math.random() - 0.5) * 18,
              radius: 8 + Math.random() * 8,
              seed: Math.floor(Math.random() * 1e9),
              alpha: 0.58,
            });
          }
          changed = true;
        }

        // Evaluate target status (units never auto-route; routing is triggered manually)
        const ratio = nearest.strength / Math.max(1, nearest.maxStrength);
        if (nearest.strength <= 0 || ratio < 0.08) {
          nearest.status = 'destroyed';
          nearest.strength = 0;
        } else if (nearest.morale < 42 || ratio < 0.48) {
          nearest.status = 'wavering';
        }
      }
    } else if (u.status === 'engaged') {
      u.status = 'steady';
    }
  }

  return changed;
}

/** Resolves cumulative unit states across all sequential keyframes */
export function resolveKeyframeSnapshots(
  baseUnits: BattleUnit[],
  keyframes: Keyframe[]
): Array<Record<string, BattleUnit>> {
  const snapshots: Array<Record<string, BattleUnit>> = [];
  let prev: Record<string, BattleUnit> = {};
  for (const u of baseUnits) {
    prev[u.id] = { ...u };
  }
  for (const kf of keyframes) {
    const next: Record<string, BattleUnit> = {};
    for (const id of Object.keys(prev)) {
      const ov = kf.units[id];
      next[id] = ov ? { ...prev[id], ...ov } : { ...prev[id] };
    }
    snapshots.push(next);
    prev = next;
  }
  return snapshots;
}

/** Produces a smoothly interpolated scene at a continuous Chronicle position (0 .. keyframes.length - 1) */
export function sampleChronicleScene(
  baseScene: BattleScene,
  snapshots: Array<Record<string, BattleUnit>>,
  timelinePos: number
): { scene: BattleScene; activeIndex: number } {
  const kfs = baseScene.keyframes;
  if (kfs.length === 0 || snapshots.length === 0) {
    return { scene: baseScene, activeIndex: 0 };
  }
  const clamped = Math.max(0, Math.min(kfs.length - 1, timelinePos));
  const idxA = Math.floor(clamped);
  const idxB = Math.min(kfs.length - 1, idxA + 1);
  const rawT = clamped - idxA;
  const t = easeInOutCubic(rawT);

  const snapA = snapshots[idxA];
  const snapB = snapshots[idxB];
  const kfActive = rawT > 0.35 ? kfs[idxB] : kfs[idxA];
  const activeIndex = rawT > 0.35 ? idxB : idxA;

  const units: BattleUnit[] = baseScene.units.map((orig) => {
    const a = snapA[orig.id] ?? orig;
    const b = snapB[orig.id] ?? a;
    if (idxA === idxB) return { ...a };
    const vis = rawT > 0.12 ? b.visible !== false : a.visible !== false;
    return {
      ...a,
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      angle: lerpAngle(a.angle, b.angle, t),
      strength: Math.round(lerp(a.strength, b.strength, t)),
      formation: rawT > 0.5 ? b.formation : a.formation,
      status: rawT > 0.5 ? b.status : a.status,
      firing: rawT > 0.45 ? b.firing : a.firing,
      visible: vis,
    };
  });

  // Animate arrows drawing on from tail to tip
  const arrowProgress =
    idxA === idxB
      ? 1
      : rawT > 0.35
        ? Math.min(1, (rawT - 0.35) / 0.48)
        : 1;
  const arrows = kfActive.arrows.map((ar) => ({
    ...ar,
    progress: arrowProgress,
  }));

  // Resolve cumulative portrait visibility & flag factions
  const pVis: Record<string, boolean> = {};
  const fFac: Record<string, FactionId> = {};
  for (let i = 0; i <= activeIndex; i++) {
    if (kfs[i].portraitVisibility) Object.assign(pVis, kfs[i].portraitVisibility);
    if (kfs[i].flagFactions) Object.assign(fFac, kfs[i].flagFactions);
  }

  const portraits = baseScene.portraits.map((p) =>
    p.id in pVis ? { ...p, visible: pVis[p.id] } : p
  );
  const flags = baseScene.flags.map((fl) =>
    fl.id in fFac ? { ...fl, faction: fFac[fl.id] } : fl
  );

  return {
    scene: {
      ...baseScene,
      units,
      arrows,
      portraits,
      flags,
      burnSites: kfActive.burnSites,
    },
    activeIndex,
  };
}
