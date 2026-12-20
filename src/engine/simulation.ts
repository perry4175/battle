import { FACTIONS, isCavalryType, isDragoonUnit } from '../data/factions';
import type {
  BattleScene,
  BattleUnit,
  FactionId,
  GroundDecal,
  Keyframe,
  MapPresetId,
} from '../types/battle';
import { battleAudio } from './audio';
import type { EffectsEngine } from './effects';
import { fireUnitWeapons, getUnitDimensions } from './renderer';
import { getElevation, getUrbanZoneAt } from './terrain';

function areEnemies(a: BattleUnit, b: BattleUnit): boolean {
  return FACTIONS[a.faction].coalition !== FACTIONS[b.faction].coalition;
}

function isFacingTarget(
  shooter: BattleUnit,
  target: BattleUnit,
  maxHalfAngleRad = 1.05
): boolean {
  if (shooter.formation === 'square') return true;
  const bearing = Math.atan2(target.y - shooter.y, target.x - shooter.x);
  const diff = Math.abs(
    Math.atan2(Math.sin(bearing - shooter.angle), Math.cos(bearing - shooter.angle))
  );
  return diff <= maxHalfAngleRad;
}

/**
 * Returns true if a living, visible friendly non-artillery block lies along
 * the shot ray between `shooter` and `target` (preventing rear ranks/brigades
 * in 2×2 clusters from firing through friendly troops ahead of them).
 * Roundshot artillery (> 290px) is allowed to fire overhead.
 */
function hasFriendlyBlocker(
  shooter: BattleUnit,
  target: BattleUnit,
  units: BattleUnit[]
): boolean {
  const dx = target.x - shooter.x;
  const dy = target.y - shooter.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 18) return false;
  if (shooter.type === 'artillery' && dist > 290) return false;

  const ux = dx / dist;
  const uy = dy / dist;

  for (let i = 0; i < units.length; i++) {
    const cand = units[i];
    if (cand.id === shooter.id || cand.id === target.id) continue;
    if (cand.visible === false || cand.strength <= 0) continue;
    if ((cand.fadeOpacity ?? 1) <= 0.08) continue;
    if (cand.type === 'hq' || cand.type === 'artillery') continue;
    if (areEnemies(shooter, cand)) continue;

    const vx = cand.x - shooter.x;
    const vy = cand.y - shooter.y;
    const proj = vx * ux + vy * uy;
    if (proj <= 6 || proj >= dist - 8) continue;

    const perp = Math.abs(vx * uy - vy * ux);
    const dims = getUnitDimensions(cand);
    const halfSpan = Math.max(dims.w, dims.h) * 0.48 + 3;
    if (perp < halfSpan) return true;
  }
  return false;
}

/**
 * Separates overlapping living, visible non-HQ blocks using oriented bounding
 * box projection (SAT) so side-by-side / tight double-rank clusters stay intact
 * while blocks never sit on top of enemy or friendly units.
 */
function resolveUnitCollisions(units: BattleUnit[], dt: number): boolean {
  const active: Array<{ u: BattleUnit; hw: number; hh: number; c: number; s: number; r: number }> = [];
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.visible === false || u.strength <= 0 || u.type === 'hq') continue;
    if ((u.fadeOpacity ?? 1) <= 0.08) continue;
    const dims = getUnitDimensions(u);
    const hw = Math.max(6, dims.w * 0.46);
    const hh = Math.max(5, dims.h * 0.46);
    const drawAng = u.angle + Math.PI / 2;
    active.push({
      u,
      hw,
      hh,
      c: Math.cos(drawAng),
      s: Math.sin(drawAng),
      r: Math.hypot(hw, hh),
    });
  }

  let movedAny = false;
  const maxPush = Math.max(4, dt * 85);

  for (let i = 0; i < active.length; i++) {
      const a = active[i];
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        // Allow active charging unit to close in and collide with its target before SAT separates them
        if (
          (a.u.charging && a.u.targetUnitId === b.u.id && (a.u.chargeCooldown ?? 0) <= 0) ||
          (b.u.charging && b.u.targetUnitId === a.u.id && (b.u.chargeCooldown ?? 0) <= 0)
        ) {
          continue;
        }
        const dx = b.u.x - a.u.x;
        const dy = b.u.y - a.u.y;
        const distSq = dx * dx + dy * dy;
        const maxR = a.r + b.r;
        if (distSq >= maxR * maxR) continue;

      // 4 SAT axes: A's local X/Y and B's local X/Y
      const axX = a.c, axY = a.s;
      const ayX = -a.s, ayY = a.c;
      const bxX = b.c, bxY = b.s;
      const byX = -b.s, byY = b.c;

      const axes: Array<[number, number]> = [
        [axX, axY],
        [ayX, ayY],
        [bxX, bxY],
        [byX, byY],
      ];

      let minOverlap = Infinity;
      let mtvX = 0;
      let mtvY = 0;
      let separated = false;

      for (let k = 0; k < 4; k++) {
        const nx = axes[k][0];
        const ny = axes[k][1];
        const distProj = dx * nx + dy * ny;
        const projA =
          a.hw * Math.abs(axX * nx + axY * ny) + a.hh * Math.abs(ayX * nx + ayY * ny);
        const projB =
          b.hw * Math.abs(bxX * nx + bxY * ny) + b.hh * Math.abs(byX * nx + byY * ny);
        const overlap = projA + projB - Math.abs(distProj);
        if (overlap <= 0.6) {
          separated = true;
          break;
        }
        if (overlap < minOverlap) {
          minOverlap = overlap;
          const sign = distProj >= 0 ? 1 : -1;
          mtvX = nx * sign;
          mtvY = ny * sign;
        }
      }

      if (separated || !Number.isFinite(minOverlap)) continue;

      // Ensure push vector exists even if centers coincide
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
        mtvX = Math.cos(i * 2.39996);
        mtvY = Math.sin(i * 2.39996);
      }

      const push = Math.min(maxPush, minOverlap * 0.52);
      const aWeight = a.u.type === 'artillery' ? 0.25 : 1;
      const bWeight = b.u.type === 'artillery' ? 0.25 : 1;
      const totalW = aWeight + bWeight;

      const pa = (push * 2 * bWeight) / totalW;
      const pb = (push * 2 * aWeight) / totalW;

      a.u.x -= mtvX * pa;
      a.u.y -= mtvY * pa;
      b.u.x += mtvX * pb;
      b.u.y += mtvY * pb;
      movedAny = true;
    }
  }
  return movedAny;
}

function findEnemyInFrontArc(
  shooter: BattleUnit,
  units: BattleUnit[],
  maxRange: number,
  maxHalfAngleRad = 1.05
): BattleUnit | null {
  let best: BattleUnit | null = null;
  let bestDist = maxRange;
  for (let i = 0; i < units.length; i++) {
    const cand = units[i];
    if (cand.id === shooter.id || cand.visible === false || cand.strength <= 0) continue;
    const fade = cand.fadeOpacity ?? 1;
    if (fade <= 0.08) continue;
    if (!areEnemies(shooter, cand)) continue;
    const d = Math.hypot(cand.x - shooter.x, cand.y - shooter.y);
    if (
      d <= bestDist &&
      isFacingTarget(shooter, cand, maxHalfAngleRad) &&
      !hasFriendlyBlocker(shooter, cand, units)
    ) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}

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

function getUnitSpeed(u: BattleUnit): number {
  if (u.formation === 'square') return 14;
  const coh = u.cohesion ?? 94;
  const fatigueMult = 0.65 + (coh / 100) * 0.4;
  switch (u.type) {
    case 'light_cavalry':
      return (u.status === 'routing' ? 92 : 74) * fatigueMult;
    case 'lancers':
      return (u.status === 'routing' ? 88 : 70) * fatigueMult;
    case 'cavalry':
      return (u.status === 'routing' ? 84 : 64) * fatigueMult;
    case 'heavy_cavalry':
      return (u.status === 'routing' ? 74 : 56) * fatigueMult;
    case 'artillery':
      return 22;
    case 'skirmisher':
      return 38 * fatigueMult;
    case 'hq':
      return 48;
    default:
      return (u.formation === 'column' ? 38 : 28) * fatigueMult;
  }
}

function getUnitRange(u: BattleUnit): number {
  switch (u.type) {
    case 'artillery':
      return 860;
    case 'skirmisher':
      return 310;
    case 'infantry':
    case 'guard':
      return u.formation === 'extended' ? 245 : 220;
    case 'cavalry':
      return isDragoonUnit(u) ? 150 : 68;
    case 'light_cavalry':
    case 'heavy_cavalry':
    case 'lancers':
      return isDragoonUnit(u) ? 150 : 68;
    case 'hq':
      return 0;
  }
}

/** Smoothly fades units out when strength hits 0 (and back in if raised > 0) */
export function stepUnitFade(units: BattleUnit[], dt: number): boolean {
  let changed = false;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const targetAlpha = u.strength <= 0 ? 0 : 1;
    const cur = u.fadeOpacity ?? targetAlpha;
    if (Math.abs(cur - targetAlpha) > 0.004) {
      const rate = dt * 0.75;
      u.fadeOpacity =
        cur > targetAlpha
          ? Math.max(targetAlpha, cur - rate)
          : Math.min(targetAlpha, cur + rate);
      changed = true;
    } else if (u.fadeOpacity !== targetAlpha) {
      u.fadeOpacity = targetAlpha;
    }
  }
  return changed;
}

export interface UnitFireTimer {
  cooldown: number;
  flash: number;
}

/**
 * Steps live ambient firing (`firing === true`) and targeted firing
 * toward `targetUnitId`. Enforces dragoon-only cavalry firing, strict facing arc
 * checks (no firing into empty air when turned away), canister shot at close range,
 * and directional blood bursts on hits.
 */
export function stepAmbientFiring(
  units: BattleUnit[],
  dt: number,
  effects: EffectsEngine,
  allowSound: boolean,
  timers?: Map<string, UnitFireTimer>,
  onImpact?: (x: number, y: number) => void,
  onBloodDecal?: (decal: GroundDecal) => void,
  onDamage?: (targetId: string, amount: number, moraleHit: number) => void
): void {
  const byId = new Map<string, BattleUnit>();
  for (const u of units) byId.set(u.id, u);

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const entry = timers
      ? timers.get(u.id) ?? { cooldown: 0.4 + Math.random() * 1.4, flash: 0 }
      : null;

    if (entry) {
      entry.flash = Math.max(0, entry.flash - dt * 5.2);
      u.flashTimer = entry.flash;
    } else if ((u.flashTimer ?? 0) > 0) {
      u.flashTimer = Math.max(0, (u.flashTimer ?? 0) - dt * 5.2);
    }

    // Cavalry never shoot unless Dragoons; HQs never shoot
    if ((isCavalryType(u.type) && !isDragoonUnit(u)) || u.type === 'hq') {
      if (timers && entry) timers.set(u.id, entry);
      continue;
    }

    const fade = u.fadeOpacity ?? (u.strength <= 0 ? 0 : 1);
    if (u.visible === false || fade <= 0.05) {
      if (timers && entry) timers.set(u.id, entry);
      continue;
    }

    const range = Math.max(120, getUnitRange(u));
    let tgt = u.targetUnitId ? byId.get(u.targetUnitId) : undefined;
    const validExplicitTarget = Boolean(
      tgt &&
        tgt.visible !== false &&
        tgt.strength > 0 &&
        Math.hypot(tgt.x - u.x, tgt.y - u.y) <= range * 1.1 &&
        isFacingTarget(u, tgt, u.type === 'artillery' ? 0.78 : 1.05) &&
        !hasFriendlyBlocker(u, tgt, units)
    );

    if (!validExplicitTarget) {
      tgt = undefined;
      if (u.firing) {
        tgt = findEnemyInFrontArc(
          u,
          units,
          range * 1.18,
          u.type === 'artillery' ? 0.85 : 1.08
        ) ?? undefined;
      }
    }

    if (!tgt) {
      if (timers && entry) timers.set(u.id, entry);
      continue;
    }

    const nextCd = (entry ? entry.cooldown : u.fireCooldown ?? Math.random() * 1.2) - dt;
    if (nextCd <= 0) {
      const dist = Math.hypot(tgt.x - u.x, tgt.y - u.y);
      const isCanister = u.type === 'artillery' && dist <= 270;
      const fireAngle = Math.atan2(tgt.y - u.y, tgt.x - u.x);
      const reset =
        u.type === 'artillery'
          ? isCanister
            ? 1.85 + Math.random() * 1.2
            : 2.2 + Math.random() * 2.0
          : 1.6 + Math.random() * 1.8;
      if (entry) {
        entry.cooldown = reset;
        entry.flash = 0.85;
      } else {
        u.fireCooldown = reset;
      }

      const targetSnap = { x: tgt.x, y: tgt.y };
      fireUnitWeapons(
        u,
        effects,
        targetSnap,
        u.type === 'artillery'
          ? (ix, iy) => {
              if (onImpact) onImpact(ix, iy);
              effects.spawnBloodBurst(ix, iy, isCanister ? 1.35 : 0.85, fireAngle);
              if (onBloodDecal && Math.random() < (isCanister ? 0.85 : 0.55)) {
                onBloodDecal({
                  id: `chr-bl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  kind: 'blood',
                  x: ix + (Math.random() - 0.5) * 16,
                  y: iy + (Math.random() - 0.5) * 16,
                  radius: isCanister ? 14 + Math.random() * 9 : 9 + Math.random() * 6,
                  seed: Math.floor(Math.random() * 1e9),
                  alpha: isCanister ? 0.88 : 0.72,
                  angle: fireAngle,
                });
              }
            }
          : undefined,
        allowSound
          ? (kind) =>
              kind === 'cannon'
                ? battleAudio.playCannon(isCanister ? 0.62 : 0.45)
                : battleAudio.playMusketVolley(4)
          : undefined
      );

      // Musket / carbine fire also splashes directional blood on the receiving ranks
      if (u.type !== 'artillery' && Math.random() < 0.62) {
        effects.spawnBloodBurst(targetSnap.x, targetSnap.y, 0.72, fireAngle);
        if (onBloodDecal && Math.random() < 0.45) {
          onBloodDecal({
            id: `chr-bl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: 'blood',
            x: targetSnap.x + (Math.random() - 0.5) * 18,
            y: targetSnap.y + (Math.random() - 0.5) * 18,
            radius: 8 + Math.random() * 6,
            seed: Math.floor(Math.random() * 1e9),
            alpha: 0.7,
            angle: fireAngle,
          });
        }
      }
      if (onDamage && tgt.strength > 0) {
        const isArt = u.type === 'artillery';
        const pct = isArt ? (isCanister ? 0.026 : 0.012) : 0.008;
        const dmg = Math.max(1, Math.min(isArt ? 14 : 6, Math.round(u.strength * pct)));
        onDamage(tgt.id, dmg, isArt ? (isCanister ? 1.8 : 0.8) : 0.5);
      }
    } else if (entry) {
      entry.cooldown = nextCd;
    } else {
      u.fireCooldown = nextCd;
    }

    if (timers && entry) timers.set(u.id, entry);
  }
}

/**
 * Steps brigade/battalion movement, player-assigned targeting, cavalry & infantry charges,
 * morale & cohesion system (flanking multipliers, HQ rally, marching fatigue, uphill drain),
 * ranged musket/cannon casualties with blood decals, Prussian arrivals, and smooth fades.
 */
export function stepCombatSimulation(
  units: BattleUnit[],
  dt: number,
  preset: MapPresetId,
  effects: EffectsEngine,
  allowSound: boolean,
  onAddDecal: (decal: GroundDecal) => void,
  battleMinutes = 690,
  shootingDamage = true
): boolean {
  let arrivalTriggered = false;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (
      u.visible === false &&
      u.arriveTimeMinutes !== undefined &&
      battleMinutes >= u.arriveTimeMinutes
    ) {
      u.visible = true;
      u.fadeOpacity = 0.05;
      u.arriveTimeMinutes = undefined;
      if (
        (u.targetX === null || u.targetX === undefined) &&
        u.waypoints &&
        u.waypoints.length > 0
      ) {
        const nextWp = u.waypoints[0];
        u.waypoints = u.waypoints.slice(1);
        u.targetX = nextWp.x;
        u.targetY = nextWp.y;
      }
      arrivalTriggered = true;
    }
  }

  let changed = stepUnitFade(units, dt) || arrivalTriggered;
  const byId = new Map<string, BattleUnit>();
  const hqs: BattleUnit[] = [];
  for (const u of units) {
    byId.set(u.id, u);
    if (u.type === 'hq' && u.visible !== false && u.strength > 0) hqs.push(u);
  }

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const fade = u.fadeOpacity ?? (u.strength <= 0 ? 0 : 1);
    if (u.visible === false || fade <= 0.02) continue;

    if (u.cohesion === undefined) u.cohesion = 94;
    if ((u.flashTimer ?? 0) > 0) {
      u.flashTimer = Math.max(0, (u.flashTimer ?? 0) - dt * 5);
    }
    if ((u.chargeCooldown ?? 0) > 0) {
      u.chargeCooldown = Math.max(0, (u.chargeCooldown ?? 0) - dt);
    }

    // Nearby friendly HQ rally boost for morale & cohesion
    let nearHq = false;
    for (let k = 0; k < hqs.length; k++) {
      const hq = hqs[k];
      if (hq.faction === u.faction || (hq.faction !== 'france' && u.faction !== 'france')) {
        if (Math.hypot(u.x - hq.x, u.y - hq.y) < 360) {
          nearHq = true;
          break;
        }
      }
    }

    // Validate explicit enemy attack/charge target
    let tgt = u.targetUnitId ? byId.get(u.targetUnitId) : undefined;
    if (tgt && (tgt.visible === false || tgt.strength <= 0)) {
      u.targetUnitId = null;
      u.charging = false;
      u.pendingTurnToTarget = false;
      tgt = undefined;
    }

    if (tgt) {
      const targetAngle = Math.atan2(tgt.y - u.y, tgt.x - u.x);
      if (u.pendingTurnToTarget) {
        u.angle = targetAngle;
        u.pendingTurnToTarget = false;
        changed = true;
      } else {
        u.angle = lerpAngle(u.angle, targetAngle, Math.min(1, dt * 6.5));
      }
      u.queuedAngle = null;
    } else {
      u.pendingTurnToTarget = false;
      u.charging = false;
    }

    // Execute queued single salvo/volley pressed while paused
    if (u.queuedSingleFire) {
      u.queuedSingleFire = false;
      const aimPos = tgt ? { x: tgt.x, y: tgt.y } : undefined;
      const onImpact = (ix: number, iy: number) => {
        if (allowSound) battleAudio.playImpact();
        onAddDecal({
          id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'crater',
          x: ix,
          y: iy,
          radius: 12 + Math.random() * 8,
          seed: Math.floor(Math.random() * 1e9),
          alpha: 0.65,
        });
      };
      fireUnitWeapons(
        u,
        effects,
        aimPos,
        u.type === 'artillery' ? onImpact : undefined,
        allowSound
          ? (kind) =>
              kind === 'cannon'
                ? battleAudio.playCannon(0.75)
                : battleAudio.playMusketVolley(6)
          : undefined
      );
      changed = true;
    }

    const range = getUnitRange(u);
    const hasOrder =
      u.targetX !== null &&
      u.targetX !== undefined &&
      u.targetY !== null &&
      u.targetY !== undefined;

    let moveX: number | null = hasOrder ? (u.targetX as number) : null;
    let moveY: number | null = hasOrder ? (u.targetY as number) : null;

    // Clear stale target if destroyed or hidden
    if (u.targetUnitId && (!tgt || tgt.visible === false || tgt.strength <= 0)) {
      u.targetUnitId = null;
      u.charging = false;
      tgt = undefined;
    }
    if (u.status === 'routing' || u.status === 'destroyed') {
      u.chargeCycleTarget = null;
      u.chargeReturnUnitId = null;
    }

    // Cavalry cycle pullback before wheeling around to re-charge
    let cyclingBack = false;
    if (!hasOrder && u.chargeCycleTarget && u.type !== 'hq') {
      moveX = u.chargeCycleTarget.x;
      moveY = u.chargeCycleTarget.y;
      cyclingBack = true;
    }

    let collidedDuringCharge = false;
    if (!hasOrder && !cyclingBack && tgt && u.type !== 'hq') {
      const distToTgt = Math.hypot(tgt.x - u.x, tgt.y - u.y);
      if (u.charging) {
        const d1 = getUnitDimensions(u);
        const d2 = getUnitDimensions(tgt);
        const collideDist = Math.max(26, Math.min(44, (d1.w + d1.h + d2.w + d2.h) * 0.25));
        if (distToTgt > collideDist) {
          moveX = tgt.x;
          moveY = tgt.y;
        } else {
          collidedDuringCharge = true;
        }
      } else if (distToTgt > Math.max(32, range)) {
        moveX = tgt.x;
        moveY = tgt.y;
      }
    }

    let isMoving = false;
    if (moveX !== null && moveY !== null) {
      const dx = moveX - u.x;
      const dy = moveY - u.y;
      const dist = Math.hypot(dx, dy);
      if (dist > (cyclingBack ? 12 : 6)) {
        isMoving = true;
        const desiredAngle = Math.atan2(dy, dx);
        u.angle = lerpAngle(u.angle, desiredAngle, Math.min(1, dt * (u.charging ? 7.5 : 4.2)));
        const elevNow = getElevation(u.x, u.y, preset);
        const elevAhead = getElevation(
          u.x + Math.cos(desiredAngle) * 24,
          u.y + Math.sin(desiredAngle) * 24,
          preset
        );
        const urbanNow = getUrbanZoneAt(u.x, u.y, preset);
        const urbanMoveMult = urbanNow ? 0.72 : 1;
        const uphill = elevAhead > elevNow;
        const slopePenalty = uphill ? Math.max(0.65, 1 - (elevAhead - elevNow) * 4) : 1.08;
        const chargeMult = u.charging ? (isCavalryType(u.type) ? 1.95 : 1.65) : cyclingBack ? 1.38 : 1;
        const spd = getUnitSpeed(u) * slopePenalty * chargeMult * urbanMoveMult;
        u.x += (dx / dist) * Math.min(dist, spd * dt);
        u.y += (dy / dist) * Math.min(dist, spd * dt);

        // Drain cohesion slightly during march / charge / uphill push
        const drain = (u.charging ? 4.2 : 0.75) + (uphill ? 1.1 : 0);
        u.cohesion = Math.max(12, u.cohesion - drain * dt);

        if ((isCavalryType(u.type) || u.charging) && Math.random() < dt * (u.charging ? 14 : 6)) {
          effects.spawnDust(u.x, u.y, u.charging ? 22 : 14);
        }
        if (allowSound && isCavalryType(u.type) && (u.charging || cyclingBack) && Math.random() < dt * 2.2) {
          battleAudio.playHooves(u.charging ? 0.95 : 0.6);
        }
        changed = true;
      } else if (cyclingBack) {
        u.chargeCycleTarget = null;
        const retId = u.chargeReturnUnitId;
        u.chargeReturnUnitId = null;
        if (retId && u.status !== 'routing' && u.status !== 'destroyed') {
          const retTgt = units.find((cand) => cand.id === retId && cand.visible !== false && cand.strength > 0);
          if (retTgt) {
            u.targetUnitId = retTgt.id;
            u.charging = true;
            u.angle = Math.atan2(retTgt.y - u.y, retTgt.x - u.x);
          }
        }
        changed = true;
      } else if (hasOrder) {
        if (u.waypoints && u.waypoints.length > 0) {
          const nextWp = u.waypoints[0];
          u.waypoints = u.waypoints.slice(1);
          u.targetX = nextWp.x;
          u.targetY = nextWp.y;
        } else {
          u.targetX = null;
          u.targetY = null;
        }
        changed = true;
      }
    } else if (!tgt && u.queuedAngle !== null && u.queuedAngle !== undefined) {
      let diff = ((u.queuedAngle - u.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) <= 0.04) {
        u.angle = u.queuedAngle;
        u.queuedAngle = null;
      } else {
        u.angle = lerpAngle(u.angle, u.queuedAngle, Math.min(1, dt * 9.5));
      }
      changed = true;
    }

    // Passive recovery when stationary & not under charge collision
    if (!isMoving && u.status !== 'routing') {
      const rec = nearHq ? 2.6 : 1.15;
      u.cohesion = Math.min(100, u.cohesion + rec * dt);
      if (u.status === 'steady' || nearHq) {
        u.morale = Math.min(100, u.morale + (nearHq ? 1.8 : 0.65) * dt);
      }
    }

    // Update dynamic wavering status based on morale & cohesion
    if (u.strength > 0 && u.status !== 'routing' && u.status !== 'destroyed') {
      if (u.morale < 38 || u.cohesion < 30) {
        u.status = 'wavering';
      } else if (u.status === 'wavering' && u.morale > 46 && u.cohesion > 40) {
        u.status = tgt || u.firing ? 'engaged' : 'steady';
      }
    }

    // Charge collision melee resolution with flanking multiplier, morale & cohesion shock
    if (u.charging && tgt && collidedDuringCharge) {
      if ((u.chargeCooldown ?? 0) <= 0) {
        u.chargeCooldown = 0.95;
        const mx = (u.x + tgt.x) / 2;
        const my = (u.y + tgt.y) / 2;

        // Flanking check: angle difference between attacker velocity and defender facing
        const atkBearing = Math.atan2(u.y - tgt.y, u.x - tgt.x);
        const relDiff = Math.abs(
          Math.atan2(Math.sin(atkBearing - tgt.angle), Math.cos(atkBearing - tgt.angle))
        );
        const flankMult = relDiff > Math.PI * 0.68 ? 1.55 : relDiff > Math.PI * 0.35 ? 1.28 : 1.0;

        const isCavalry = isCavalryType(u.type);
        const defenderSquare =
          tgt.formation === 'square' && (tgt.type === 'infantry' || tgt.type === 'guard');
        const cavShockBonus =
          u.type === 'heavy_cavalry'
            ? 1.28
            : u.type === 'lancers'
              ? 1.18
              : u.type === 'light_cavalry'
                ? 0.88
                : 1;

        let dmgToTarget: number;
        let counterDmg = 0;

        if (isCavalry) {
          if (defenderSquare) {
            dmgToTarget = Math.max(12, Math.round(u.strength * 0.08 * cavShockBonus));
            counterDmg = Math.max(24, Math.round(tgt.strength * 0.16));
            u.morale = Math.max(0, u.morale - 12);
            u.cohesion = Math.max(0, (u.cohesion ?? 90) - 18);
          } else {
            dmgToTarget = Math.max(38, Math.round(u.strength * 0.34 * cavShockBonus * flankMult));
            counterDmg = Math.max(8, Math.round(tgt.strength * 0.06));
            tgt.morale = Math.max(0, tgt.morale - 14 * flankMult);
            tgt.cohesion = Math.max(0, (tgt.cohesion ?? 90) - 22 * flankMult);
          }
        } else {
          dmgToTarget = Math.max(26, Math.round(u.strength * 0.2 * flankMult));
          counterDmg = Math.max(10, Math.round(tgt.strength * 0.08));
          tgt.morale = Math.max(0, tgt.morale - 9 * flankMult);
          tgt.cohesion = Math.max(0, (tgt.cohesion ?? 90) - 12 * flankMult);
        }

        tgt.strength = Math.max(0, tgt.strength - dmgToTarget);
        u.strength = Math.max(0, u.strength - counterDmg);
        tgt.flashTimer = 0.85;
        u.flashTimer = 0.85;

        if (tgt.strength <= 0) {
          tgt.status = 'destroyed';
          tgt.firing = false;
          u.charging = false;
          u.targetUnitId = null;
        }
        if (u.strength <= 0) {
          u.status = 'destroyed';
          u.firing = false;
          u.charging = false;
          u.targetUnitId = null;
        }

        const impactAngle = Math.atan2(tgt.y - u.y, tgt.x - u.x);
        effects.spawnImpact(mx, my, 1.05);
        effects.spawnBloodBurst(mx, my, isCavalry ? 1.75 : 1.45, impactAngle);
        effects.spawnDust(mx, my, 28);
        if (getUrbanZoneAt(mx, my, preset)) {
          effects.spawnSmokePuff(mx, my, 26);
        }
        onAddDecal({
          id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'blood',
          x: mx + (Math.random() - 0.5) * 18,
          y: my + (Math.random() - 0.5) * 18,
          radius: (isCavalry ? 20 : 17) + Math.random() * 12,
          seed: Math.floor(Math.random() * 1e9),
          alpha: 0.9,
          angle: impactAngle,
        });
        if (allowSound) {
          battleAudio.playImpact();
          if (isCavalry) {
            battleAudio.playHooves(0.9);
          } else {
            battleAudio.playMusketVolley(4);
          }
        }

        // Cavalry cycle-charge: pull back after impact then wheel around to re-charge!
        if (isCavalry && u.strength > 0 && tgt.strength > 0 && u.status !== 'routing') {
          const pullDist = 122 + Math.random() * 24;
          const lateral = (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 18);
          const bx = -Math.cos(impactAngle);
          const by = -Math.sin(impactAngle);
          const px = -by;
          const py = bx;
          u.chargeCycleTarget = {
            x: u.x + bx * pullDist + px * lateral,
            y: u.y + by * pullDist + py * lateral,
          };
          u.chargeReturnUnitId = tgt.id;
          u.charging = false;
        }
        changed = true;
      }
      continue;
    }

    // Ranged firing: only non-HQ units and only dragoons among cavalry.
    // Units do NOT continuously shoot unless facing an enemy within range with clear LOS!
    const canShoot = u.type !== 'hq' && (!isCavalryType(u.type) || isDragoonUnit(u));
    let fireTarget: BattleUnit | undefined;
    if (canShoot && !u.charging && !cyclingBack) {
      if (
        tgt &&
        Math.hypot(tgt.x - u.x, tgt.y - u.y) <= Math.max(60, range) &&
        isFacingTarget(u, tgt, u.type === 'artillery' ? 0.78 : 1.05) &&
        !hasFriendlyBlocker(u, tgt, units)
      ) {
        fireTarget = tgt;
      } else if (u.firing) {
        fireTarget =
          findEnemyInFrontArc(
            u,
            units,
            Math.max(120, range),
            u.type === 'artillery' ? 0.85 : 1.08
          ) ?? undefined;
      }
    }

    if (fireTarget) {
      u.fireCooldown = (u.fireCooldown ?? Math.random() * 0.8) - dt;
      if (u.fireCooldown <= 0) {
        const distToFire = Math.hypot(fireTarget.x - u.x, fireTarget.y - u.y);
        const isCanister = u.type === 'artillery' && distToFire <= 270;
        const fireAngle = Math.atan2(fireTarget.y - u.y, fireTarget.x - u.x);

        u.fireCooldown =
          u.type === 'artillery'
            ? isCanister
              ? 1.75 + Math.random() * 0.75
              : 2.2 + Math.random() * 1.1
            : 1.5 + Math.random() * 0.85;

        const targetPos = { x: fireTarget.x, y: fireTarget.y };
        const onImpact = (ix: number, iy: number) => {
          if (allowSound) battleAudio.playImpact();
          if (!isCanister) {
            onAddDecal({
              id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'crater',
              x: ix,
              y: iy,
              radius: 11 + Math.random() * 8,
              seed: Math.floor(Math.random() * 1e9),
              alpha: 0.65,
            });
          }
          // Artillery impacts always burst blood when hitting troops
          effects.spawnBloodBurst(ix, iy, isCanister ? 1.55 : 0.95, fireAngle);
          onAddDecal({
            id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: 'blood',
            x: ix + (Math.random() - 0.5) * 16,
            y: iy + (Math.random() - 0.5) * 16,
            radius: isCanister ? 16 + Math.random() * 10 : 10 + Math.random() * 7,
            seed: Math.floor(Math.random() * 1e9),
            alpha: isCanister ? 0.9 : 0.74,
            angle: fireAngle,
          });
        };

        fireUnitWeapons(
          u,
          effects,
          targetPos,
          u.type === 'artillery' ? onImpact : undefined,
          allowSound
            ? (kind) =>
                kind === 'cannon'
                  ? battleAudio.playCannon(isCanister ? 0.85 : 0.65)
                  : battleAudio.playMusketVolley(5)
            : undefined
        );

        // Apply very light ranged attrition when shootingDamage option is enabled
        const targetUrban = getUrbanZoneAt(fireTarget.x, fireTarget.y, preset);
        if (shootingDamage) {
          const coverMult = targetUrban
            ? isCanister
              ? 0.78
              : targetUrban.cover
            : 1;
          const volleyBase =
            u.type === 'artillery'
              ? isCanister
                ? 0.048
                : 0.024
              : 0.015;
          const dmg = Math.max(
            1,
            Math.round(
              u.strength *
                volleyBase *
                (u.type === 'guard' ? 1.18 : 1) *
                coverMult
            )
          );
          const moraleShock =
            (u.type === 'artillery' ? (isCanister ? 2.6 : 1.1) : 0.6) *
            (targetUrban ? 0.72 : 1);
          const cohShock =
            (u.type === 'artillery' ? (isCanister ? 3.2 : 1.4) : 0.75) *
            (targetUrban ? 0.72 : 1);

          fireTarget.strength = Math.max(0, fireTarget.strength - dmg);
          fireTarget.morale = Math.max(0, fireTarget.morale - moraleShock);
          fireTarget.cohesion = Math.max(0, (fireTarget.cohesion ?? 90) - cohShock);

          if (fireTarget.strength <= 0) {
            fireTarget.status = 'destroyed';
            fireTarget.firing = false;
            if (u.targetUnitId === fireTarget.id) u.targetUnitId = null;
          }
        }

        if (targetUrban && Math.random() < 0.55) {
          effects.spawnSmokePuff(fireTarget.x, fireTarget.y, 24);
        }

        // Musket volleys also trigger directional blood splatters & stains
        if (u.type !== 'artillery') {
          effects.spawnBloodBurst(fireTarget.x, fireTarget.y, 0.82, fireAngle);
          if (Math.random() < 0.65) {
            onAddDecal({
              id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'blood',
              x: fireTarget.x + (Math.random() - 0.5) * 18,
              y: fireTarget.y + (Math.random() - 0.5) * 18,
              radius: 10 + Math.random() * 8,
              seed: Math.floor(Math.random() * 1e9),
              alpha: 0.76,
              angle: fireAngle,
            });
          }
        }
        changed = true;
      }
    }
  }

  if (resolveUnitCollisions(units, dt)) {
    changed = true;
  }

  return changed;
}

/** Sample a point + travel heading along a multi-waypoint path */
function samplePolylinePath(
  pts: Array<{ x: number; y: number }>,
  t: number
): { x: number; y: number; heading: number | null; totalLen: number } {
  if (pts.length <= 1) {
    return { x: pts[0]?.x ?? 0, y: pts[0]?.y ?? 0, heading: null, totalLen: 0 };
  }
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(l);
    totalLen += l;
  }
  if (totalLen < 1) {
    return { x: pts[0].x, y: pts[0].y, heading: null, totalLen: 0 };
  }
  const targetDist = Math.max(0, Math.min(1, t)) * totalLen;
  let accum = 0;
  for (let i = 0; i < segLens.length; i++) {
    const sl = segLens[i];
    if (accum + sl >= targetDist || i === segLens.length - 1) {
      const localT = sl > 0.001 ? Math.max(0, Math.min(1, (targetDist - accum) / sl)) : 0;
      const p0 = pts[i];
      const p1 = pts[i + 1];
      return {
        x: lerp(p0.x, p1.x, localT),
        y: lerp(p0.y, p1.y, localT),
        heading: sl > 1 ? Math.atan2(p1.y - p0.y, p1.x - p0.x) : null,
        totalLen,
      };
    }
    accum += sl;
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y, heading: null, totalLen };
}

/** Builds a trailing wake behind an advancing unit along its polyline path */
function sampleTrailSegment(
  pts: Array<{ x: number; y: number }>,
  t: number
): Array<{ x: number; y: number }> | undefined {
  if (pts.length < 2 || t <= 0.06 || t >= 0.96) return undefined;
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    totalLen += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  }
  if (totalLen < 70) return undefined;

  const trailSpan = Math.min(0.45, Math.max(0.18, 160 / totalLen));
  const tStart = Math.max(0, t - trailSpan);
  const tEnd = Math.max(tStart, t - 0.015);
  if (tEnd - tStart < 0.04) return undefined;

  const steps = 8;
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const sampleT = lerp(tStart, tEnd, i / steps);
    const p = samplePolylinePath(pts, sampleT);
    out.push({ x: p.x, y: p.y });
  }
  return out;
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
      if (ov) {
        next[id] = {
          ...prev[id],
          ...ov,
          waypoints: ov.waypoints,
          charging: ov.charging ?? false,
          targetUnitId: ov.targetUnitId !== undefined ? ov.targetUnitId : null,
        };
      } else {
        next[id] = {
          ...prev[id],
          waypoints: undefined,
          charging: false,
          targetUnitId: null,
        };
      }
    }
    snapshots.push(next);
    prev = next;
  }
  return snapshots;
}

/** Builds deterministic cumulative blood/crater decals for Chronicle up to timelinePos */
export function computeChronicleDecalsUpTo(
  baseScene: BattleScene,
  timelinePos: number
): GroundDecal[] {
  const out: GroundDecal[] = [...baseScene.decals];
  const kfs = baseScene.keyframes;
  if (kfs.length === 0) return out;
  const clamped = Math.max(0, Math.min(kfs.length - 1, timelinePos));
  const fullIdx = Math.floor(clamped);
  const frac = clamped - fullIdx;

  for (let i = 0; i <= fullIdx; i++) {
    const kf = kfs[i];
    if (!kf.decals) continue;
    for (let j = 0; j < kf.decals.length; j++) {
      const d = kf.decals[j];
      const threshold = d.atT ?? 0.25;
      if (i < fullIdx || frac >= threshold || (fullIdx === kfs.length - 1 && i === fullIdx)) {
        out.push({
          id: `chr-dc-${i}-${j}`,
          kind: d.kind,
          x: d.x,
          y: d.y,
          radius: d.radius,
          alpha: d.alpha ?? 0.84,
          angle: d.angle,
          seed: (i + 1) * 97711 + (j + 1) * 13109,
        });
      }
    }
  }
  return out;
}

/** Steps Chronicle ambient firing, artillery impact plumes, charging dust, and melee clash bursts */
export function stepChronicleEffects(
  units: BattleUnit[],
  dt: number,
  effects: EffectsEngine,
  allowSound: boolean,
  timers?: Map<string, UnitFireTimer>,
  preset?: MapPresetId,
  onBloodDecal?: (decal: GroundDecal) => void,
  onShotDamage?: (targetId: string, amount: number, moraleHit: number) => void
): void {
  stepAmbientFiring(
    units,
    dt,
    effects,
    allowSound,
    timers,
    (ix, iy) => {
      effects.spawnImpact(ix, iy, 0.78);
      if (preset && getUrbanZoneAt(ix, iy, preset)) {
        effects.spawnSmokePuff(ix, iy, 22);
      }
    },
    onBloodDecal,
    onShotDamage
  );

  const byId = new Map<string, BattleUnit>();
  for (const u of units) byId.set(u.id, u);

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const fade = u.fadeOpacity ?? (u.strength <= 0 ? 0 : 1);
    if (u.visible === false || fade <= 0.05) continue;

    if (u.charging || (isCavalryType(u.type) && u.status === 'engaged')) {
      if (Math.random() < dt * (u.charging ? 5.2 : 1.8)) {
        effects.spawnDust(u.x, u.y, u.charging ? 19 : 11);
      }
      if (allowSound && isCavalryType(u.type) && u.charging && Math.random() < dt * 0.45) {
        battleAudio.playHooves(0.75);
      }
    }

    if (u.charging) {
      let tgt = u.targetUnitId ? byId.get(u.targetUnitId) : undefined;
      if (!tgt || tgt.visible === false || tgt.strength <= 0 || Math.hypot(tgt.x - u.x, tgt.y - u.y) >= 95) {
        // Fallback: detect any nearby enemy unit so Chronicle charges without explicit targetUnitId still clash!
        let bestDist = 95;
        for (let j = 0; j < units.length; j++) {
          const cand = units[j];
          if (cand.visible === false || cand.strength <= 0 || cand.type === 'hq') continue;
          if (!areEnemies(u, cand)) continue;
          const d = Math.hypot(cand.x - u.x, cand.y - u.y);
          if (d < bestDist) {
            bestDist = d;
            tgt = cand;
          }
        }
      }
      if (tgt && tgt.visible !== false && Math.hypot(tgt.x - u.x, tgt.y - u.y) < 95) {
        if (Math.random() < dt * 2.1) {
          const mx = (u.x + tgt.x) / 2;
          const my = (u.y + tgt.y) / 2;
          const dir = Math.atan2(tgt.y - u.y, tgt.x - u.x);
          effects.spawnImpact(mx, my, 0.78);
          effects.spawnBloodBurst(mx, my, 1.38, dir);
          if (allowSound) {
            if (isCavalryType(u.type)) {
              battleAudio.playHooves(0.85);
            } else {
              battleAudio.playImpact();
            }
          }
          if (onBloodDecal) {
            onBloodDecal({
              id: `chr-bl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'blood',
              x: mx + (Math.random() - 0.5) * 16,
              y: my + (Math.random() - 0.5) * 16,
              radius: 13 + Math.random() * 8,
              seed: Math.floor(Math.random() * 1e9),
              alpha: 0.86,
              angle: dir,
            });
          }
          if (preset && getUrbanZoneAt(mx, my, preset)) {
            effects.spawnSmokePuff(mx, my, 24);
          }
        }
      }
    }
  }
}

/** Smoothly interpolates Chronicle documentary camera position and zoom across keyframes */
export function sampleChronicleCamera(
  keyframes: Keyframe[],
  timelinePos: number
): { x: number; y: number; zoom: number } | null {
  if (keyframes.length === 0) return null;
  const hasAny = keyframes.some((kf) => Boolean(kf.camera));
  if (!hasAny) return null;

  const clamped = Math.max(0, Math.min(keyframes.length - 1, timelinePos));
  const idxA = Math.floor(clamped);
  const idxB = Math.min(keyframes.length - 1, idxA + 1);
  const t = easeInOutCubic(clamped - idxA);

  const fallback = { x: 2000, y: 1280, zoom: 0.42 };
  const camA = keyframes[idxA]?.camera ?? fallback;
  const camB = keyframes[idxB]?.camera ?? camA;

  return {
    x: lerp(camA.x, camB.x, t),
    y: lerp(camA.y, camB.y, t),
    zoom: lerp(camA.zoom, camB.zoom, t),
  };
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
    if (idxA === idxB) {
      const fade = a.strength <= 0 ? 0 : (a.fadeOpacity ?? 1);
      return { ...a, fadeOpacity: fade, lineRatio: undefined, marchTrail: undefined };
    }

    const visA = a.visible !== false;
    const visB = b.visible !== false;
    const vis = visA || visB;
    const strength = Math.round(lerp(a.strength, b.strength, t));
    const morale = Math.round(lerp(a.morale ?? 92, b.morale ?? 92, t));
    const cohesion = Math.round(lerp(a.cohesion ?? 94, b.cohesion ?? 94, t));

    let fadeOpacity = 1;
    if (!visA && visB) {
      fadeOpacity = Math.min(1, rawT / 0.16);
    } else if (visA && !visB) {
      fadeOpacity = Math.max(0, 1 - rawT / 0.65);
    } else if (b.strength <= 0 && a.strength > 0) {
      fadeOpacity = strength <= 0 ? 0 : Math.min(1, strength / Math.max(40, a.strength * 0.25));
    } else if (b.strength <= 0 && a.strength <= 0) {
      fadeOpacity = 0;
    }

    const path =
      b.waypoints && b.waypoints.length > 0 && visB
        ? [{ x: a.x, y: a.y }, ...b.waypoints, { x: b.x, y: b.y }]
        : [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];

    let x = lerp(a.x, b.x, t);
    let y = lerp(a.y, b.y, t);
    let angle = lerpAngle(a.angle, b.angle, t);

    if (b.waypoints && b.waypoints.length > 0 && visB) {
      const sampled = samplePolylinePath(path, t);
      x = sampled.x;
      y = sampled.y;
      if (sampled.heading !== null && sampled.totalLen > 16) {
        if (rawT < 0.78) {
          angle = lerpAngle(a.angle, sampled.heading, Math.min(1, rawT * 4.5));
        } else {
          const endBlend = (rawT - 0.78) / 0.22;
          angle = lerpAngle(sampled.heading, b.angle, endBlend);
        }
      }
    }

    let lineRatio: number | undefined;
    if (a.formation === 'column' && b.formation === 'line') {
      lineRatio = Math.max(0, Math.min(1, (rawT - 0.14) / 0.54));
    } else if (a.formation === 'line' && b.formation === 'column') {
      lineRatio = 1 - Math.max(0, Math.min(1, (rawT - 0.12) / 0.48));
    }

    // Continuous swirling weave for Ney's cavalry between Allied big squares during kf-7 / kf-8
    const isNeySwirl =
      (kfActive.id === 'kf-7' || kfActive.id === 'kf-8') &&
      isCavalryType(a.type) &&
      (Boolean(b.charging) || Boolean(a.charging)) &&
      (orig.id.startsWith('fr-kellermann-') ||
        orig.id.startsWith('fr-milhaud-') ||
        orig.id.startsWith('fr-guard-cav-'));
    if (isNeySwirl) {
      let hash = 0;
      for (let c = 0; c < orig.id.length; c++) hash = (hash * 31 + orig.id.charCodeAt(c)) % 1000;
      const phase = (hash / 1000) * Math.PI * 2;
      const dirSign = hash % 2 === 0 ? 1 : -1;
      const cycle = (rawT * 3.1 + timelinePos * 1.4) * Math.PI * 2 + phase;
      const rx = 56 + (hash % 34);
      const ry = 74 + (hash % 28);
      const ox = Math.sin(cycle) * rx * dirSign;
      const oy = Math.sin(cycle * 0.5 + 0.4) * Math.cos(cycle) * ry * 1.35;
      const vx = Math.cos(cycle) * rx * dirSign;
      const vy = (Math.cos(cycle * 0.5 + 0.4) * Math.cos(cycle) * 0.5 - Math.sin(cycle * 0.5 + 0.4) * Math.sin(cycle)) * ry * 1.35;
      x += ox;
      y += oy;
      if (Math.hypot(vx, vy) > 4) {
        angle = Math.atan2(vy, vx);
      }
    }

    const marchTrail =
      visB && a.type !== 'hq' ? sampleTrailSegment(path, t) : undefined;

    return {
      ...a,
      x,
      y,
      angle,
      strength,
      morale,
      cohesion,
      fadeOpacity,
      lineRatio,
      marchTrail,
      formation:
        a.formation === 'column' && b.formation === 'line'
          ? rawT > 0.35
            ? 'line'
            : 'column'
          : rawT > 0.45
            ? b.formation
            : a.formation,
      status: rawT > 0.45 ? b.status : a.status,
      firing: rawT > 0.35 ? b.firing : a.firing,
      charging: rawT > 0.08 && rawT < 0.96 ? Boolean(b.charging) : false,
      targetUnitId: rawT > 0.2 ? (b.targetUnitId ?? null) : (a.targetUnitId ?? null),
      visible: vis,
    };
  });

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

  // Resolve cumulative portrait visibility & animated flag lowering/swapping/raising
  const pVisA: Record<string, boolean> = {};
  const pVisB: Record<string, boolean> = {};
  const fFacA: Record<string, FactionId> = {};
  const fFacB: Record<string, FactionId> = {};
  for (let i = 0; i <= idxA; i++) {
    if (kfs[i].portraitVisibility) Object.assign(pVisA, kfs[i].portraitVisibility);
    if (kfs[i].flagFactions) Object.assign(fFacA, kfs[i].flagFactions);
  }
  for (let i = 0; i <= idxB; i++) {
    if (kfs[i].portraitVisibility) Object.assign(pVisB, kfs[i].portraitVisibility);
    if (kfs[i].flagFactions) Object.assign(fFacB, kfs[i].flagFactions);
  }

  const portraits = baseScene.portraits.map((p) => {
    const baseVis = p.visible !== false;
    const va = p.id in pVisA ? pVisA[p.id] : baseVis;
    const vb = p.id in pVisB ? pVisB[p.id] : baseVis;
    let fadeOpacity = vb ? 1 : 0;
    if (idxA !== idxB) {
      if (va && !vb) {
        fadeOpacity = Math.max(0, 1 - rawT / 0.38);
      } else if (!va && vb) {
        fadeOpacity = Math.min(1, rawT / 0.28);
      } else {
        fadeOpacity = va ? 1 : 0;
      }
    }
    return {
      ...p,
      visible: va || vb,
      fadeOpacity,
    };
  });

  const flags = baseScene.flags.map((fl) => {
    const fa = fl.id in fFacA ? fFacA[fl.id] : fl.faction;
    const fb = fl.id in fFacB ? fFacB[fl.id] : fl.faction;
    if (idxA === idxB || fa === fb) {
      return { ...fl, faction: fb, raiseProgress: 1 };
    }
    // Smooth lower (0..0.24) -> faction swap at 0.24 -> raise (0.24..0.56)
    if (rawT < 0.24) {
      return { ...fl, faction: fa, raiseProgress: Math.max(0, 1 - rawT / 0.24) };
    }
    if (rawT < 0.56) {
      return { ...fl, faction: fb, raiseProgress: Math.min(1, (rawT - 0.24) / 0.32) };
    }
    return { ...fl, faction: fb, raiseProgress: 1 };
  });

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
