import {
  FACTIONS,
  FLAG_IMAGES,
  isCavalryType,
  isDragoonUnit,
  PORTRAIT_PRESETS,
} from '../data/factions';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BattleArrow,
  type BattleFlag,
  type BattleLabel,
  type BattlePortrait,
  type BattleScene,
  type BattleUnit,
  type CameraState,
  type FactionId,
  type MapLayers,
  type PlacementConfig,
  type Selection,
  type ToolId,
  type UnitScale,
} from '../types/battle';
import type { EffectsEngine } from './effects';
import { getHistoricalPlaces, type TerrainCache } from './terrain';

/** Image cache for commander portraits and custom map backgrounds */
const imageCache = new Map<string, HTMLImageElement>();
const failedImages = new Set<string>();

export function getCachedImage(url: string | undefined | null): HTMLImageElement | null {
  if (!url || failedImages.has(url)) return null;
  const existing = imageCache.get(url);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => failedImages.add(url);
  img.src = url;
  imageCache.set(url, img);
  return null;
}

const SCALE_MULT: Record<UnitScale, number> = {
  battalion: 0.44,
  brigade: 0.66,
  division: 0.96,
  corps: 1.22,
};

export function getUnitDimensions(unit: BattleUnit): { w: number; h: number } {
  const m = SCALE_MULT[unit.scale] ?? 1;
  if (unit.type === 'artillery') {
    const guns = Math.max(2, Math.min(12, unit.guns ?? 6));
    const drawnGuns = Math.max(2, Math.min(5, Math.round(guns / 2)));
    return { w: Math.max(64, drawnGuns * 26) * m, h: 24 * m };
  }
  if (unit.type === 'hq') {
    return { w: unit.scale === 'battalion' ? 18 : 28 * m, h: unit.scale === 'battalion' ? 18 : 28 * m };
  }
  if (unit.type === 'skirmisher') {
    return { w: unit.scale === 'battalion' ? 24 : 58 * m, h: unit.scale === 'battalion' ? 5.5 : 13 * m };
  }
  if (unit.formation === 'square') {
    const s = unit.scale === 'battalion' ? 16 : 38 * m;
    return { w: s, h: s };
  }
  if (unit.scale === 'battalion') {
    if (unit.lineRatio !== undefined && !isCavalryType(unit.type)) {
      const lr = Math.max(0, Math.min(1, unit.lineRatio));
      return {
        w: 15 + (28 - 15) * lr,
        h: 19 + (9.5 - 19) * lr,
      };
    }
    if (unit.formation === 'extended' && !isCavalryType(unit.type)) {
      // Split extended thin line: wider, thinner 2-sub-block battalion line
      return { w: 46, h: 5.5 };
    }
    if (unit.formation === 'column') {
      return { w: 15, h: 19 };
    }
    // Sleek Epic History TV battalion blocks matching user reference screenshots
    if (isCavalryType(unit.type)) {
      return { w: 25, h: 9 };
    }
    return { w: 28, h: 9.5 };
  }
  if (unit.lineRatio !== undefined && !isCavalryType(unit.type)) {
    const lr = Math.max(0, Math.min(1, unit.lineRatio));
    return {
      w: (34 + (66 - 34) * lr) * m,
      h: (42 + (22 - 42) * lr) * m,
    };
  }
  if (unit.formation === 'extended' && !isCavalryType(unit.type)) {
    return { w: 100 * m, h: 12 * m };
  }
  if (unit.formation === 'column') {
    return { w: 34 * m, h: 42 * m };
  }
  // Classic Epic History TV sleek wide horizontal block (ratio ~ 3 : 1.05)
  if (isCavalryType(unit.type)) {
    return { w: 60 * m, h: 22 * m };
  }
  return { w: 66 * m, h: 22 * m };
}

export function getRotateHandlePos(unit: BattleUnit): { x: number; y: number } {
  const { h } = getUnitDimensions(unit);
  const dist = h / 2 + 22;
  return {
    x: unit.x + Math.cos(unit.angle) * dist,
    y: unit.y + Math.sin(unit.angle) * dist,
  };
}

export function getPortraitBounds(p: BattlePortrait): { w: number; h: number } {
  const s = p.scale || 1;
  if (p.frameStyle === 'medallion') {
    return { w: 96 * s, h: 96 * s };
  }
  if (p.frameStyle === 'epic') {
    return { w: 108 * s, h: 128 * s };
  }
  if (p.frameStyle === 'banner') {
    return { w: 126 * s, h: 162 * s };
  }
  return { w: 102 * s, h: 134 * s };
}

export function screenToWorld(
  sx: number,
  sy: number,
  viewW: number,
  viewH: number,
  cam: CameraState
): { x: number; y: number } {
  return {
    x: (sx - viewW / 2) / cam.zoom + cam.x,
    y: (sy - viewH / 2) / cam.zoom + cam.y,
  };
}

export function worldToScreen(
  wx: number,
  wy: number,
  viewW: number,
  viewH: number,
  cam: CameraState
): { x: number; y: number } {
  return {
    x: (wx - cam.x) * cam.zoom + viewW / 2,
    y: (wy - cam.y) * cam.zoom + viewH / 2,
  };
}

function drawFactionBlock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  factionId: FactionId,
  cavalryType: 'light_cavalry' | 'cavalry' | 'heavy_cavalry' | 'lancers' | null,
  goldTrim: boolean
): void {
  const f = FACTIONS[factionId];
  const hw = w / 2;
  const hh = h / 2;

  // Main glossy vertical gradient (faithful to Epic History TV reference image)
  const grad = ctx.createLinearGradient(0, -hh, 0, hh);
  grad.addColorStop(0, f.colorHighlight);
  grad.addColorStop(0.18, f.colorLight);
  grad.addColorStop(0.72, f.colorDark);
  grad.addColorStop(1, f.colorBorder);

  ctx.fillStyle = grad;
  ctx.fillRect(-hw, -hh, w, h);

  if (cavalryType) {
    // Cavalry: upper-left triangle (grey = light, white = medium, black = heavy, white + 2 lances = lancers)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-hw, -hh);
    ctx.lineTo(hw, -hh);
    ctx.lineTo(-hw, hh);
    ctx.closePath();
    const tGrad = ctx.createLinearGradient(0, -hh, 0, hh);
    if (cavalryType === 'light_cavalry') {
      tGrad.addColorStop(0, '#b5bcc7');
      tGrad.addColorStop(0.55, '#8a929e');
      tGrad.addColorStop(1, '#636a75');
    } else if (cavalryType === 'heavy_cavalry') {
      tGrad.addColorStop(0, '#363b45');
      tGrad.addColorStop(0.55, '#191c22');
      tGrad.addColorStop(1, '#08090c');
    } else {
      tGrad.addColorStop(0, '#ffffff');
      tGrad.addColorStop(0.55, '#eef0f4');
      tGrad.addColorStop(1, '#cfd5df');
    }
    ctx.fillStyle = tGrad;
    ctx.fill();

    if (cavalryType === 'lancers') {
      ctx.clip();
      const lances: Array<[number, number, number, number]> = [
        [-hw + w * 0.11, -hh + h * 0.68, -hw + w * 0.34, -hh + h * 0.14],
        [-hw + w * 0.24, -hh + h * 0.56, -hw + w * 0.47, -hh + h * 0.09],
      ];
      for (const [x1, y1, x2, y2] of lances) {
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const ux = Math.cos(ang);
        const uy = Math.sin(ang);
        const px = -uy;
        const py = ux;

        // Slender lance shaft
        ctx.strokeStyle = '#1b1814';
        ctx.lineWidth = Math.max(1.05, Math.min(1.45, h * 0.075));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Sharp steel lance point
        ctx.fillStyle = '#2c323d';
        ctx.beginPath();
        ctx.moveTo(x2 + ux * 2.5, y2 + uy * 2.5);
        ctx.lineTo(x2 - ux * 1.1 + px * 1.35, y2 - uy * 1.1 + py * 1.35);
        ctx.lineTo(x2 - ux * 1.1 - px * 1.35, y2 - uy * 1.1 - py * 1.35);
        ctx.closePath();
        ctx.fill();

        // Tiny lance pennon flag right below the tip
        ctx.fillStyle = '#b91f28';
        ctx.beginPath();
        ctx.moveTo(x2 - ux * 1.3, y2 - uy * 1.3);
        ctx.lineTo(x2 - ux * 4.4 + px * 2.1, y2 - uy * 4.4 + py * 2.1);
        ctx.lineTo(x2 - ux * 3.4, y2 - uy * 3.4);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Subtle horizontal specular sheen across top 38%
  const sheen = ctx.createLinearGradient(0, -hh, 0, -hh + h * 0.42);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-hw + 1, -hh + 1, w - 2, h * 0.42);

  // Subtle inner bottom shadow for crisp beveled depth
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.fillRect(-hw + 1, hh - 2.4, w - 2, 1.8);

  // Crisp outer edge border
  ctx.strokeStyle = f.colorBorder;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-hw, -hh, w, h);

  if (goldTrim) {
    ctx.strokeStyle = f.trimColor;
    ctx.lineWidth = 1.9;
    ctx.strokeRect(-hw + 1.4, -hh + 1.4, w - 2.8, h - 2.8);
  } else {
    // Very fine top highlight line
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-hw + 1.2, -hh + 1.2);
    ctx.lineTo(hw - 1.2, -hh + 1.2);
    ctx.stroke();
  }
}

/** Deterministic crack fractures & crimson blood stains across damaged unit blocks */
function drawBlockDamageOverlay(
  ctx: CanvasRenderingContext2D,
  unit: BattleUnit,
  w: number,
  h: number
): void {
  if (unit.maxStrength <= 0 || unit.strength >= unit.maxStrength * 0.92) return;
  const dmg = Math.max(0, Math.min(1, 1 - unit.strength / unit.maxStrength));
  if (dmg < 0.08) return;

  let seed = 0;
  for (let i = 0; i < unit.id.length; i++) {
    seed = ((seed << 5) - seed + unit.id.charCodeAt(i)) | 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return ((seed >>> 0) % 10000) / 10000;
  };

  const hw = w / 2;
  const hh = h / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(-hw + 0.5, -hh + 0.5, w - 1, h - 1);
  ctx.clip();

  // Dark soaked crimson blood stains scaling with casualties
  const bloodCount = Math.min(7, Math.max(1, Math.floor(dmg * 7.5)));
  for (let i = 0; i < bloodCount; i++) {
    const bx = (rand() - 0.5) * w * 0.92;
    const by = (rand() - 0.5) * h * 0.85;
    const br = Math.max(1.8, Math.min(w, h) * (0.22 + dmg * 0.32) * (0.7 + rand() * 0.6));
    const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    bg.addColorStop(0, `rgba(116, 10, 14, ${0.65 + dmg * 0.25})`);
    bg.addColorStop(0.55, `rgba(148, 16, 20, ${0.42 + dmg * 0.22})`);
    bg.addColorStop(1, 'rgba(92, 8, 12, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Jagged fracture cracks radiating across block surface
  const crackCount = Math.min(5, Math.max(1, Math.floor(dmg * 5.2)));
  ctx.strokeStyle = `rgba(14, 10, 8, ${0.62 + dmg * 0.32})`;
  ctx.lineWidth = Math.max(0.65, Math.min(1.3, h * 0.095));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < crackCount; i++) {
    let cx = (rand() - 0.5) * w * 0.8;
    let cy = i % 2 === 0 ? -hh : hh;
    const dirY = i % 2 === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const segs = 2 + Math.floor(rand() * 2);
    for (let s = 0; s < segs; s++) {
      cx += (rand() - 0.5) * w * 0.24;
      cy += dirY * (h * (0.26 + dmg * 0.22) * (0.7 + rand() * 0.5));
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Fine fracture highlight rim on severe damage
    if (dmg > 0.36) {
      ctx.strokeStyle = 'rgba(255, 224, 210, 0.22)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.strokeStyle = `rgba(14, 10, 8, ${0.62 + dmg * 0.32})`;
      ctx.lineWidth = Math.max(0.65, Math.min(1.3, h * 0.095));
    }
  }

  ctx.restore();
}

function drawUnit(
  ctx: CanvasRenderingContext2D,
  unit: BattleUnit,
  selected: boolean,
  time: number,
  showLabel: boolean,
  allUnits?: BattleUnit[],
  ghost = false
): void {
  if (unit.visible === false && !ghost) return;
  const fade = ghost ? 1 : (unit.fadeOpacity ?? (unit.strength <= 0 ? 0 : 1));
  if (fade <= 0.01 && !selected && !ghost) return;

  const f = FACTIONS[unit.faction];
  const { w, h } = getUnitDimensions(unit);
  const hw = w / 2;
  const hh = h / 2;

  let alpha = ghost ? 0.58 : fade;
  if (unit.strength <= 0 && selected && !ghost) alpha = Math.max(0.28, fade);
  else if (unit.status === 'routing') alpha *= 0.62 + 0.18 * Math.sin(time * 9);
  else if (unit.status === 'wavering') alpha *= 0.84 + 0.1 * Math.sin(time * 5);

  // Subtle Epic History TV segmented march wake behind moving Chronicle units
  if (!ghost && unit.marchTrail && unit.marchTrail.length >= 2 && alpha > 0.12) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeStyle =
      f.coalition === 'french'
        ? 'rgba(154, 184, 248, 0.52)'
        : unit.faction === 'prussia'
          ? 'rgba(198, 206, 222, 0.48)'
          : 'rgba(248, 241, 220, 0.58)';
    ctx.lineWidth = Math.max(8, Math.min(20, w * 0.44));
    ctx.setLineDash([4.5, 5.5]);
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(unit.marchTrail[0].x, unit.marchTrail[0].y);
    for (let i = 1; i < unit.marchTrail.length; i++) {
      ctx.lineTo(unit.marchTrail[i].x, unit.marchTrail[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(unit.x, unit.y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // March order line (drawn in world orientation before rotating)
  if (
    !ghost &&
    unit.targetX !== null &&
    unit.targetX !== undefined &&
    unit.targetY !== null &&
    unit.targetY !== undefined
  ) {
    const dx = unit.targetX - unit.x;
    const dy = unit.targetY - unit.y;
    if (Math.hypot(dx, dy) > 10) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = selected ? '#dfc07b' : 'rgba(241, 236, 225, 0.45)';
      ctx.lineWidth = selected ? 2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dx, dy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = selected ? '#dfc07b' : 'rgba(241, 236, 225, 0.55)';
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Attack target line when selected
  if (!ghost && selected && unit.targetUnitId && allUnits) {
    const tgt = allUnits.find((item) => item.id === unit.targetUnitId);
    if (tgt && tgt.visible !== false) {
      const dx = tgt.x - unit.x;
      const dy = tgt.y - unit.y;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(224, 78, 72, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dx, dy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(224, 78, 72, 0.92)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(dx, dy, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Rotate so local -Y points in facing direction `unit.angle`
  ctx.save();
  ctx.rotate(unit.angle + Math.PI / 2);

  // Crisp fast drop shadow (offset rect avoids slow Gaussian blur over hundreds of battalion blocks)
  const isBat = unit.scale === 'battalion';
  ctx.save();
  if (isBat && unit.type !== 'artillery') {
    if (unit.formation !== 'square' && unit.type !== 'skirmisher') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(-hw + 1.4, -hh + 1.8, w, h);
    }
  } else {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 2.5;
    ctx.shadowOffsetY = 3.5;
  }

  if (unit.type === 'artillery') {
    // Distinct spaced-out top-down Napoleonic cannons (central shaded barrel, flanking wheels, carriage trail)
    const guns = Math.max(2, Math.min(12, unit.guns ?? 6));
    const drawnGuns = Math.max(2, Math.min(5, Math.round(guns / 2)));
    const spacing = w / drawnGuns;
    const cs = Math.max(0.84, Math.min(1.18, SCALE_MULT[unit.scale] * 1.15));
    const recoilY =
      (unit.flashTimer ?? 0) > 0
        ? Math.sin(Math.min(1, unit.flashTimer ?? 0) * Math.PI * 0.5) * 3.1
        : 0;

    for (let i = 0; i < drawnGuns; i++) {
      const gx = -hw + spacing * (i + 0.5);
      ctx.save();
      ctx.translate(gx, recoilY);
      ctx.scale(cs, cs);

      // Axle crossbar
      ctx.fillStyle = f.colorBorder;
      ctx.fillRect(-4.6, -0.4, 9.2, 1.8);

      // Flanking carriage wheels (tall shaded vertical wheels matching reference)
      const wheelGrad = ctx.createLinearGradient(0, -4.4, 0, 5.4);
      wheelGrad.addColorStop(0, f.colorHighlight);
      wheelGrad.addColorStop(0.5, f.colorLight);
      wheelGrad.addColorStop(1, f.colorBorder);
      ctx.fillStyle = wheelGrad;
      ctx.strokeStyle = f.colorBorder;
      ctx.lineWidth = 0.9;

      ctx.fillRect(-5.0, -4.0, 2.3, 9.0);
      ctx.strokeRect(-5.0, -4.0, 2.3, 9.0);
      ctx.fillRect(2.7, -4.0, 2.3, 9.0);
      ctx.strokeRect(2.7, -4.0, 2.3, 9.0);

      // Carriage trail extending rearward (+Y)
      ctx.fillStyle = f.colorDark;
      ctx.fillRect(-1.35, 3.2, 2.7, 5.2);
      ctx.strokeStyle = f.colorBorder;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-1.35, 3.2, 2.7, 5.2);

      // Central tapered cannon barrel pointing toward -Y with cylindrical sheen
      const barrelGrad = ctx.createLinearGradient(-2.0, 0, 2.0, 0);
      barrelGrad.addColorStop(0, f.colorBorder);
      barrelGrad.addColorStop(0.32, f.colorLight);
      barrelGrad.addColorStop(0.52, f.colorHighlight);
      barrelGrad.addColorStop(0.75, f.colorDark);
      barrelGrad.addColorStop(1, f.colorBorder);
      ctx.fillStyle = barrelGrad;

      ctx.beginPath();
      ctx.moveTo(-1.45, -10.5); // flat muzzle left
      ctx.lineTo(1.45, -10.5);  // flat muzzle right
      ctx.lineTo(1.95, 3.4);    // wider breech right
      ctx.lineTo(-1.95, 3.4);   // wider breech left
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = f.colorBorder;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Subtle muzzle rim highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(-1.3, -10.4, 2.6, 1.1);

      ctx.restore();
    }
  } else if (unit.type === 'skirmisher') {
    const segs = 4;
    const gap = 4.5;
    const sw = (w - gap * (segs - 1)) / segs;
    for (let i = 0; i < segs; i++) {
      ctx.save();
      ctx.translate(-hw + i * (sw + gap) + sw / 2, 0);
      drawFactionBlock(ctx, sw, h, unit.faction, null, false);
      ctx.restore();
    }
  } else if (unit.type === 'hq') {
    drawFactionBlock(ctx, w, h, unit.faction, null, true);
    // Crisp 5-point brass commander star in center
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = f.trimColor;
    ctx.beginPath();
    const outer = Math.min(w, h) * 0.3;
    const inner = outer * 0.44;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (unit.formation === 'square') {
    // Iconic hollow Waterloo infantry square (4 beveled glossy walls!)
    const wall = Math.max(7, w * 0.24);
    ctx.save();
    ctx.translate(0, -hh + wall / 2);
    drawFactionBlock(ctx, w, wall, unit.faction, null, unit.type === 'guard');
    ctx.restore();
    ctx.save();
    ctx.translate(0, hh - wall / 2);
    drawFactionBlock(ctx, w, wall, unit.faction, null, unit.type === 'guard');
    ctx.restore();
    ctx.save();
    ctx.translate(-hw + wall / 2, 0);
    drawFactionBlock(ctx, wall, h - wall * 2 + 2, unit.faction, null, unit.type === 'guard');
    ctx.restore();
    ctx.save();
    ctx.translate(hw - wall / 2, 0);
    drawFactionBlock(ctx, wall, h - wall * 2 + 2, unit.faction, null, unit.type === 'guard');
    ctx.restore();
    // Subtle translucent interior patch
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(20, 18, 14, 0.24)';
    ctx.fillRect(-hw + wall, -hh + wall, w - wall * 2, h - wall * 2);
  } else if (unit.formation === 'extended' && !isCavalryType(unit.type)) {
    // Split extended thin line: 2 crisp side-by-side thinner sub-blocks with subtle center gap
    const gap = Math.max(1.8, Math.min(3.5, w * 0.04));
    const subW = (w - gap) / 2;
    ctx.save();
    ctx.translate(-(subW + gap) / 2, 0);
    drawFactionBlock(ctx, subW, h, unit.faction, null, unit.type === 'guard');
    ctx.restore();
    ctx.save();
    ctx.translate((subW + gap) / 2, 0);
    drawFactionBlock(ctx, subW, h, unit.faction, null, unit.type === 'guard');
    ctx.restore();
    if (unit.type === 'guard') {
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = f.trimColor;
      ctx.beginPath();
      ctx.moveTo(0, -2.5);
      ctx.lineTo(2.5, 0);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-2.5, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const cavVariant = isCavalryType(unit.type)
      ? (unit.type as 'light_cavalry' | 'cavalry' | 'heavy_cavalry' | 'lancers')
      : null;
    drawFactionBlock(
      ctx,
      w,
      h,
      unit.faction,
      cavVariant,
      unit.type === 'guard'
    );
    // Guard subtle centered brass diamond emblem
    if (unit.type === 'guard') {
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = f.trimColor;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 4);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Battle damage cracks & blood splatters directly on block (replaces strength bar)
  if (!ghost && unit.type !== 'artillery' && unit.type !== 'hq') {
    drawBlockDamageOverlay(ctx, unit, w, h);
  }

  // Subtle tiny facing chevron notch on front edge (-Y)
  if (unit.type !== 'artillery' && unit.type !== 'hq') {
    const chW = isBat ? 2.2 : 3.5;
    const chH = isBat ? 1.8 : 2.6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-chW, -hh + 0.4);
    ctx.lineTo(chW, -hh + 0.4);
    ctx.lineTo(0, -hh - chH);
    ctx.closePath();
    ctx.fill();
  }

  // Brief firing highlight flash across front edge
  if ((unit.flashTimer ?? 0) > 0) {
    ctx.fillStyle = `rgba(255, 232, 156, ${Math.min(0.85, unit.flashTimer ?? 0)})`;
    ctx.fillRect(-hw, -hh - 2, w, 4);
  }

  // Selection outline & rotation handle stem
  if (selected && !ghost) {
    ctx.strokeStyle = '#dfc07b';
    ctx.lineWidth = 2;
    ctx.strokeRect(-hw - 4.5, -hh - 4.5, w + 9, h + 9);

    ctx.beginPath();
    ctx.moveTo(0, -hh - 4.5);
    ctx.lineTo(0, -hh - 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -hh - 22, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0c0e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#dfc07b';
    ctx.stroke();
  }

  ctx.restore(); // end rotation

  // Queued facing arrow indicator while paused
  if (!ghost && unit.queuedAngle !== null && unit.queuedAngle !== undefined) {
    ctx.save();
    ctx.rotate(unit.queuedAngle);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#dfc07b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(36, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#dfc07b';
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(33, -4.5);
    ctx.lineTo(33, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crisp serif documentary unit caption (never on artillery, brigades, or battalions)
  if (
    showLabel &&
    unit.name &&
    !ghost &&
    unit.type !== 'artillery' &&
    unit.scale !== 'brigade' &&
    unit.scale !== 'battalion'
  ) {
    const offset = Math.abs(Math.sin(unit.angle + Math.PI / 2)) * hw + Math.abs(Math.cos(unit.angle + Math.PI / 2)) * hh;
    const ly = offset + 9;
    ctx.font = `600 9.5px "Source Serif 4", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = 'rgba(8, 10, 12, 0.84)';
    ctx.lineJoin = 'round';
    ctx.strokeText(unit.name, 0, ly);
    ctx.fillStyle = selected ? '#f7e4b4' : '#f4efe4';
    ctx.fillText(unit.name, 0, ly);
  }

  ctx.restore();
}

function quadPoint(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
    y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
  };
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  ar: BattleArrow,
  selected: boolean,
  time: number
): void {
  const f = FACTIONS[ar.faction];
  const progress = Math.max(0.02, Math.min(1, ar.progress ?? 1));
  const opacity = ar.opacity ?? 0.78;

  // Sub-sample quadratic curve up to `progress`
  const steps = 28;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * progress;
    pts.push(quadPoint(ar.x1, ar.y1, ar.cx, ar.cy, ar.x2, ar.y2, t));
  }
  const tip = pts[pts.length - 1];
  const prev = pts[Math.max(0, pts.length - 2)];
  const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x);

  const headLen = Math.max(18, ar.width * 1.45);
  const headHalf = Math.max(13, ar.width * 0.98);

  // Trim shaft slightly before tip so arrowhead sits crisply
  let shaftEndIdx = pts.length - 1;
  while (
    shaftEndIdx > 1 &&
    Math.hypot(tip.x - pts[shaftEndIdx].x, tip.y - pts[shaftEndIdx].y) < headLen * 0.65
  ) {
    shaftEndIdx--;
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineCap = ar.style === 'retreat' || ar.style === 'bombardment' ? 'round' : 'butt';
  ctx.lineJoin = 'round';

  const strokeColor = ar.style === 'bombardment' ? '#d89b3c' : f.arrowColor;
  const edgeColor = ar.style === 'bombardment' ? '#4a2b08' : f.colorBorder;

  // Directional gradient sheen matching Epic History TV sweeping tactical arrows
  const tailPt = pts[0];
  const arrowGrad = ctx.createLinearGradient(tailPt.x, tailPt.y, tip.x, tip.y);
  if (ar.luminous && ar.style !== 'retreat') {
    arrowGrad.addColorStop(0, 'rgba(229, 198, 108, 0.78)');
    arrowGrad.addColorStop(0.55, 'rgba(248, 229, 146, 0.92)');
    arrowGrad.addColorStop(1, '#fff8d4');
  } else {
    arrowGrad.addColorStop(0, strokeColor);
    arrowGrad.addColorStop(1, ar.style === 'bombardment' ? '#f3c16a' : f.colorHighlight);
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= shaftEndIdx; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }

  if (ar.style === 'retreat') {
    ctx.setLineDash([12, 9]);
  } else if (ar.style === 'bombardment') {
    ctx.setLineDash([4, 10]);
  }

  // Soft shadow & dark outline
  ctx.shadowColor = ar.luminous ? 'rgba(255, 240, 175, 0.35)' : 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = ar.luminous ? 12 : 6;
  ctx.shadowOffsetY = ar.luminous ? 0 : 2;
  ctx.strokeStyle = ar.luminous ? 'rgba(42, 34, 16, 0.75)' : edgeColor;
  ctx.lineWidth = ar.width + (ar.luminous ? 2.2 : 2.8);
  ctx.stroke();

  // Main ribbon fill
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = ar.style === 'advance' || ar.style === 'charge' || ar.luminous ? arrowGrad : strokeColor;
  ctx.lineWidth = ar.width;
  ctx.stroke();

  // Animated bright pulse chevrons along charge/advance arrows
  if (ar.style === 'charge' || ar.style === 'advance') {
    ctx.setLineDash([8, 22]);
    ctx.lineDashOffset = -time * (ar.style === 'charge' ? 54 : 26);
    ctx.strokeStyle =
      ar.style === 'charge'
        ? 'rgba(255, 248, 214, 0.48)'
        : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = ar.width * 0.36;
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Crisp arrowhead
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(-headLen, -headHalf);
  ctx.lineTo(-headLen * 0.74, 0);
  ctx.lineTo(-headLen, headHalf);
  ctx.closePath();
  ctx.fillStyle = ar.luminous ? '#fff7d2' : (ar.style === 'advance' || ar.style === 'charge' ? f.colorHighlight : strokeColor);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ar.luminous ? 'rgba(42, 34, 16, 0.75)' : edgeColor;
  ctx.stroke();
  ctx.restore();

  // Optional label along midpoint
  if (ar.label && progress > 0.55) {
    const mid = quadPoint(ar.x1, ar.y1, ar.cx, ar.cy, ar.x2, ar.y2, 0.5);
    ctx.globalAlpha = Math.min(1, (progress - 0.55) * 3);
    ctx.font = 'italic 600 13px "Source Serif 4", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(8, 10, 12, 0.88)';
    ctx.strokeText(ar.label, mid.x, mid.y - ar.width * 0.85 - 6);
    ctx.fillStyle = '#f6f0e2';
    ctx.fillText(ar.label, mid.x, mid.y - ar.width * 0.85 - 6);
  }

  ctx.restore();

  // Interactive bezier handles when selected
  if (selected) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(223, 192, 123, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ar.x1, ar.y1);
    ctx.lineTo(ar.cx, ar.cy);
    ctx.lineTo(ar.x2, ar.y2);
    ctx.stroke();
    ctx.setLineDash([]);

    const handles = [
      { x: ar.x1, y: ar.y1, r: 5.5, fill: '#0b0c0e' },
      { x: ar.cx, y: ar.cy, r: 6.2, fill: '#c8a65e' },
      { x: ar.x2, y: ar.y2, r: 5.5, fill: '#0b0c0e' },
    ];
    for (const h of handles) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.fillStyle = h.fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#dfc07b';
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFlag(
  ctx: CanvasRenderingContext2D,
  flag: BattleFlag,
  selected: boolean,
  time: number
): void {
  const s = flag.scale || 1;
  const isPennant = flag.style === 'pennant';
  const poleH = (isPennant ? 38 : 54) * s;
  const fw = (isPennant ? 32 : 46) * s;
  const fh = (isPennant ? 19 : 28) * s;

  ctx.save();
  ctx.translate(flag.x, flag.y);

  // Ground shadow dot
  ctx.beginPath();
  ctx.ellipse(3 * s, 2 * s, 8 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  ctx.fill();

  const headerH = flag.label ? 12.5 * s : 0;
  const raisedTopY = -poleH + 2 * s;
  const loweredTopY = -fh - 3 * s;
  const raise = Math.max(0, Math.min(1, flag.raiseProgress ?? 1));
  const topY = loweredTopY + (raisedTopY - loweredTopY) * raise;
  const totalPoleH = poleH + headerH;

  // Metallic / timber pole
  ctx.strokeStyle = '#1e1b17';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -totalPoleH);
  ctx.stroke();
  ctx.strokeStyle = '#b4b8be';
  ctx.lineWidth = 1.0 * s;
  ctx.beginPath();
  ctx.moveTo(-0.3, 0);
  ctx.lineTo(-0.3, -totalPoleH);
  ctx.stroke();

  // Golden finial
  ctx.fillStyle = '#e5c163';
  ctx.beginPath();
  if (flag.faction === 'france') {
    ctx.moveTo(0, -totalPoleH - 6 * s);
    ctx.lineTo(3.4 * s, -totalPoleH - 1.8 * s);
    ctx.lineTo(0, -totalPoleH + 1 * s);
    ctx.lineTo(-3.4 * s, -totalPoleH - 1.8 * s);
  } else {
    ctx.arc(0, -totalPoleH - 2 * s, 2.3 * s, 0, Math.PI * 2);
  }
  ctx.fill();

  // Epic History TV crisp silver-white label bar directly above the pole
  if (flag.label) {
    const barW = Math.max(fw + 4 * s, (flag.label.length * 5.6 + 10) * s);
    const barX = -barW * 0.12;
    const barY = raisedTopY - headerH - 2 * s;
    const f = FACTIONS[flag.faction];

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.58)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    const barGrad = ctx.createLinearGradient(0, barY, 0, barY + headerH);
    barGrad.addColorStop(0, '#f4f4f2');
    barGrad.addColorStop(1, '#cfd2d8');
    ctx.fillStyle = barGrad;
    ctx.fillRect(barX, barY, barW, headerH);
    ctx.restore();

    ctx.fillStyle = f.colorLight;
    ctx.fillRect(barX, barY + headerH - 1.8 * s, barW, 1.8 * s);

    ctx.strokeStyle = '#1b1d22';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(barX, barY, barW, headerH);

    ctx.fillStyle = '#111318';
    ctx.font = `700 ${Math.max(7, Math.round(7.6 * s))}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(flag.label.toUpperCase(), barX + barW / 2, barY + headerH * 0.46, barW - 4);
  }

  // Multi-strip traveling sine wave animation for genuinely rippling cloth
  const strips = 18;
  const flagImg = getCachedImage(FLAG_IMAGES[flag.faction]);
  const seedPhase = flag.x * 0.027 + flag.y * 0.019;

  const sampleWave = (u: number) => {
    const phase = time * 5.6 - u * 4.9 + seedPhase;
    const waveScale = 0.25 + 0.75 * raise;
    const amp = (isPennant ? 3.8 : 4.6) * s * Math.pow(u, 0.82) * waveScale;
    const dy = Math.sin(phase) * amp;
    const shade = Math.cos(phase) * 0.22 * u;
    const hFactor = isPennant ? 1 - u * 0.86 : 1;
    return { dy, shade, hFactor };
  };

  const ptsTop: Array<{ x: number; y: number }> = [];
  const ptsBot: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= strips; i++) {
    const u = i / strips;
    const { dy, hFactor } = sampleWave(u);
    const centerY = topY + fh * 0.5 + dy;
    const halfH = (fh * hFactor) / 2;
    const px = 1 + u * fw;
    ptsTop.push({ x: px, y: centerY - halfH });
    ptsBot.push({ x: px, y: centerY + halfH });
  }

  const paintFlatStripColor = (uMid: number, x0: number, y0: number, sw: number, sh: number) => {
    if (flag.faction === 'allied') {
      ctx.fillStyle = '#ae1c28';
      ctx.fillRect(x0, y0, sw, sh * 0.34);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x0, y0 + sh * 0.33, sw, sh * 0.34);
      ctx.fillStyle = '#21468b';
      ctx.fillRect(x0, y0 + sh * 0.66, sw, sh * 0.35);
    } else if (flag.faction === 'brunswick') {
      ctx.fillStyle = '#0047ab';
      ctx.fillRect(x0, y0, sw, sh * 0.52);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x0, y0 + sh * 0.5, sw, sh * 0.52);
    } else if (flag.faction === 'austria') {
      ctx.fillStyle = '#161618';
      ctx.fillRect(x0, y0, sw, sh * 0.52);
      ctx.fillStyle = '#e2b93b';
      ctx.fillRect(x0, y0 + sh * 0.5, sw, sh * 0.52);
    } else if (flag.faction === 'russia') {
      ctx.fillStyle = '#f3f1ea';
      ctx.fillRect(x0, y0, sw, sh * 0.34);
      ctx.fillStyle = '#1c40a8';
      ctx.fillRect(x0, y0 + sh * 0.33, sw, sh * 0.34);
      ctx.fillStyle = '#c42026';
      ctx.fillRect(x0, y0 + sh * 0.66, sw, sh * 0.35);
    } else if (flag.faction === 'france') {
      ctx.fillStyle = uMid < 0.333 ? '#002395' : uMid < 0.667 ? '#ffffff' : '#ed2939';
      ctx.fillRect(x0, y0, sw, sh);
    } else {
      ctx.fillStyle = FACTIONS[flag.faction].colorLight;
      ctx.fillRect(x0, y0, sw, sh);
    }
  };

  for (let i = 0; i < strips; i++) {
    const u0 = i / strips;
    const u1 = (i + 1) / strips;
    const uMid = (u0 + u1) / 2;
    const { shade } = sampleWave(uMid);
    const tl = ptsTop[i];
    const tr = ptsTop[i + 1];
    const br = ptsBot[i + 1];
    const bl = ptsBot[i];

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tl.x - 0.3, tl.y);
    ctx.lineTo(tr.x + 0.3, tr.y);
    ctx.lineTo(br.x + 0.3, br.y);
    ctx.lineTo(bl.x - 0.3, bl.y);
    ctx.closePath();
    ctx.clip();

    const minY = Math.min(tl.y, tr.y);
    const maxY = Math.max(bl.y, br.y);
    const sliceW = tr.x - tl.x + 0.9;
    const sliceH = Math.max(2, maxY - minY);

    if (flagImg) {
      const sx = u0 * flagImg.naturalWidth;
      const sw = Math.max(1, (u1 - u0) * flagImg.naturalWidth);
      ctx.drawImage(
        flagImg,
        sx,
        0,
        sw,
        flagImg.naturalHeight,
        tl.x - 0.3,
        minY,
        sliceW,
        sliceH
      );
    } else {
      paintFlatStripColor(uMid, tl.x - 0.3, minY, sliceW, sliceH);
    }

    // Dynamic highlight / shadow across moving cloth folds
    if (shade > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${shade})`;
      ctx.fillRect(tl.x - 0.3, minY, sliceW, sliceH);
    } else if (shade < -0.01) {
      ctx.fillStyle = `rgba(0, 0, 0, ${-shade * 1.45})`;
      ctx.fillRect(tl.x - 0.3, minY, sliceW, sliceH);
    }
    ctx.restore();
  }

  // Crisp outer outline along waving flag edges
  ctx.beginPath();
  ctx.moveTo(ptsTop[0].x, ptsTop[0].y);
  for (let i = 1; i <= strips; i++) ctx.lineTo(ptsTop[i].x, ptsTop[i].y);
  for (let i = strips; i >= 0; i--) ctx.lineTo(ptsBot[i].x, ptsBot[i].y);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(12, 12, 14, 0.78)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  if (selected) {
    ctx.strokeStyle = '#dfc07b';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-10, -totalPoleH - 10, fw + 20, totalPoleH + 18);
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/** Draws a crisp flat faction/country flag filling a rectangle (portrait fallback) */
export function drawFactionFlagRect(
  ctx: CanvasRenderingContext2D,
  factionId: FactionId,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): void {
  const flagImg = getCachedImage(FLAG_IMAGES[factionId]);
  if (flagImg) {
    const imgRatio = flagImg.naturalWidth / flagImg.naturalHeight;
    const boxRatio = rw / rh;
    let dw = rw;
    let dh = rh;
    if (imgRatio > boxRatio) {
      dh = rh;
      dw = dh * imgRatio;
    } else {
      dw = rw;
      dh = dw / imgRatio;
    }
    ctx.drawImage(flagImg, rx + (rw - dw) / 2, ry + (rh - dh) / 2, dw, dh);
    return;
  }
  if (factionId === 'allied') {
    ctx.fillStyle = '#ae1c28';
    ctx.fillRect(rx, ry, rw, rh / 3 + 0.5);
    ctx.fillStyle = '#f8f7f3';
    ctx.fillRect(rx, ry + rh / 3, rw, rh / 3 + 0.5);
    ctx.fillStyle = '#21468b';
    ctx.fillRect(rx, ry + (rh * 2) / 3, rw, rh / 3 + 0.5);
  } else if (factionId === 'brunswick') {
    ctx.fillStyle = '#0047ab';
    ctx.fillRect(rx, ry, rw, rh / 2 + 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx, ry + rh / 2, rw, rh / 2 + 0.5);
  } else if (factionId === 'austria') {
    ctx.fillStyle = '#161618';
    ctx.fillRect(rx, ry, rw, rh / 2 + 0.5);
    ctx.fillStyle = '#e2b93b';
    ctx.fillRect(rx, ry + rh / 2, rw, rh / 2 + 0.5);
  } else if (factionId === 'russia') {
    ctx.fillStyle = '#f3f1ea';
    ctx.fillRect(rx, ry, rw, rh / 3 + 0.5);
    ctx.fillStyle = '#1c40a8';
    ctx.fillRect(rx, ry + rh / 3, rw, rh / 3 + 0.5);
    ctx.fillStyle = '#c42026';
    ctx.fillRect(rx, ry + (rh * 2) / 3, rw, rh / 3 + 0.5);
  } else if (factionId === 'france') {
    ctx.fillStyle = '#002395';
    ctx.fillRect(rx, ry, rw / 3 + 0.5, rh);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx + rw / 3, ry, rw / 3 + 0.5, rh);
    ctx.fillStyle = '#ed2939';
    ctx.fillRect(rx + (rw * 2) / 3, ry, rw / 3 + 0.5, rh);
  } else {
    ctx.fillStyle = FACTIONS[factionId].colorLight;
    ctx.fillRect(rx, ry, rw, rh);
  }
}

function drawPortrait(
  ctx: CanvasRenderingContext2D,
  p: BattlePortrait,
  selected: boolean
): void {
  const pAlpha = p.fadeOpacity ?? (p.visible === false ? 0 : 1);
  if (pAlpha <= 0.01 && !selected) return;
  const f = FACTIONS[p.faction];
  const { w, h } = getPortraitBounds(p);
  const hw = w / 2;
  const hh = h / 2;

  ctx.save();
  ctx.globalAlpha = pAlpha <= 0.01 ? 0.35 : pAlpha;

  // Optional delicate brass leader line to anchored position
  if (
    p.anchorX !== null &&
    p.anchorX !== undefined &&
    p.anchorY !== null &&
    p.anchorY !== undefined
  ) {
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 166, 94, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.anchorX, p.anchorY);
    ctx.stroke();
    ctx.fillStyle = '#c8a65e';
    ctx.beginPath();
    ctx.arc(p.anchorX, p.anchorY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(p.x, p.y);
  const img = getCachedImage(p.imageUrl);
  const preset = PORTRAIT_PRESETS.find((item) => item.id === p.presetId);

  const drawArtwork = (rx: number, ry: number, rw: number, rh: number) => {
    if (img) {
      // Crop slightly inward (more on jerome to trim the decorative green frame border cleanly)
      const crop = p.presetId === 'jerome' ? 1.15 : 1.07;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = rw / rh;
      let dw = rw * crop;
      let dh = rh * crop;
      if (imgRatio > boxRatio) {
        dh = rh * crop;
        dw = dh * imgRatio;
      } else {
        dw = rw * crop;
        dh = dw / imgRatio;
      }
      const vertBias = p.presetId === 'jerome' ? 0.32 : 0.14;
      ctx.drawImage(img, rx + (rw - dw) / 2, ry + (rh - dh) * vertBias, dw, dh);
    } else {
      // Country/faction flag fallback instead of monogram initials
      drawFactionFlagRect(ctx, p.faction, rx, ry, rw, rh);
      // Subtle warm parchment vignette for portrait-frame depth
      const fg = ctx.createRadialGradient(
        rx + rw / 2,
        ry + rh / 2,
        Math.min(rw, rh) * 0.16,
        rx + rw / 2,
        ry + rh / 2,
        Math.max(rw, rh) * 0.72
      );
      fg.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      fg.addColorStop(1, 'rgba(8, 10, 14, 0.42)');
      ctx.fillStyle = fg;
      ctx.fillRect(rx, ry, rw, rh);
    }
  };

  if (p.frameStyle === 'epic') {
    // Classic Epic History TV documentary portrait card with silver-white top header & map pin pole
    const headerH = Math.round(20 * p.scale);
    const poleH = Math.round(16 * p.scale);

    // Pin pole extending beneath portrait frame
    ctx.beginPath();
    ctx.ellipse(2 * p.scale, hh + poleH, 6 * p.scale, 2.4 * p.scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fill();

    ctx.strokeStyle = '#1b1d22';
    ctx.lineWidth = 2.6 * p.scale;
    ctx.beginPath();
    ctx.moveTo(0, hh);
    ctx.lineTo(0, hh + poleH);
    ctx.stroke();
    ctx.strokeStyle = '#c4c7ce';
    ctx.lineWidth = 1.1 * p.scale;
    ctx.beginPath();
    ctx.moveTo(-0.3, hh);
    ctx.lineTo(-0.3, hh + poleH);
    ctx.stroke();

    // Outer card shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.78)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#15181e';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.restore();

    // Metallic silver-white top nameplate bar
    const hGrad = ctx.createLinearGradient(0, -hh, 0, -hh + headerH);
    hGrad.addColorStop(0, '#f5f5f2');
    hGrad.addColorStop(0.55, '#e2e4e8');
    hGrad.addColorStop(1, '#c3c6cd');
    ctx.fillStyle = hGrad;
    ctx.fillRect(-hw, -hh, w, headerH);

    // Crisp faction color accent line along bottom of header bar
    ctx.fillStyle = f.colorLight;
    ctx.fillRect(-hw, -hh + headerH - 2.4 * p.scale, w, 2.4 * p.scale);

    ctx.fillStyle = '#101216';
    ctx.font = `700 ${Math.round(10.5 * p.scale)}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.name.toUpperCase(), 0, -hh + headerH * 0.46, w - 10);

    // Portrait artwork below header
    const imgPad = 2.5 * p.scale;
    const imgY = -hh + headerH + imgPad * 0.4;
    const imgH = h - headerH - imgPad * 1.4;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-hw + imgPad, imgY, w - imgPad * 2, imgH);
    ctx.clip();
    drawArtwork(-hw + imgPad, imgY, w - imgPad * 2, imgH);
    ctx.restore();

    // Silver-grey outer documentary frame border
    ctx.strokeStyle = '#aeb3bc';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-hw, -hh, w, h);
    ctx.strokeStyle = 'rgba(10, 11, 14, 0.85)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-hw - 0.8, -hh - 0.8, w + 1.6, h + 1.6);
  } else if (p.frameStyle === 'medallion') {
    const r = hw;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0e1014';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 2.5, 0, Math.PI * 2);
    ctx.clip();
    drawArtwork(-r, -r, r * 2, r * 2);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = f.colorLight;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r - 2.2, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#c8a65e';
    ctx.stroke();

    ctx.font = `600 ${Math.round(12 * p.scale)}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(8, 10, 12, 0.92)';
    ctx.strokeText(p.name, 0, r + 6);
    ctx.fillStyle = '#f4efe2';
    ctx.fillText(p.name, 0, r + 6);
  } else {
    // Classic Epic History TV framed oil portrait plaque (or banner)
    const pad = p.frameStyle === 'banner' ? 0 : 4;
    const footerH = Math.round(28 * p.scale);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(-hw + pad, -hh + pad, w - pad * 2, h - footerH - pad);
    ctx.clip();
    drawArtwork(-hw + pad, -hh + pad, w - pad * 2, h - footerH - pad);
    // Soft bottom vignette blending into nameplate
    const vig = ctx.createLinearGradient(0, hh - footerH - 28, 0, hh - footerH);
    vig.addColorStop(0, 'rgba(10,12,16,0)');
    vig.addColorStop(1, 'rgba(10,12,16,0.92)');
    ctx.fillStyle = vig;
    ctx.fillRect(-hw + pad, hh - footerH - 28, w - pad * 2, 28);
    ctx.restore();

    // Nameplate bar
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(-hw + pad, hh - footerH, w - pad * 2, footerH - pad);

    // Thin faction accent hairline above name
    ctx.fillStyle = f.colorLight;
    ctx.fillRect(-hw + pad, hh - footerH, w - pad * 2, 2.2);

    ctx.fillStyle = '#f3ede0';
    ctx.font = `600 ${Math.round(11.5 * p.scale)}px "Cinzel", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.name, 0, hh - footerH / 2 - 2 * p.scale, w - 12);

    if (p.title) {
      ctx.fillStyle = '#b4ab97';
      ctx.font = `italic ${Math.round(8.8 * p.scale)}px "Source Serif 4", Georgia, serif`;
      ctx.fillText(p.title, 0, hh - 7.5 * p.scale, w - 12);
    }

    // Refined outer brass frame
    ctx.strokeStyle = 'rgba(200, 166, 94, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-hw, -hh, w, h);
  }

  if (selected) {
    ctx.strokeStyle = '#dfc07b';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(-hw - 6, -hh - 6, w + 12, h + 12);
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawCustomLabel(
  ctx: CanvasRenderingContext2D,
  lbl: BattleLabel,
  selected: boolean
): void {
  const fontSize = lbl.size === 'lg' ? 28 : lbl.size === 'md' ? 18 : 13;
  const family =
    lbl.size === 'lg'
      ? `"Cinzel", Georgia, serif`
      : `"Source Serif 4", Georgia, serif`;
  ctx.save();
  ctx.translate(lbl.x, lbl.y);
  ctx.font = `600 ${fontSize}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = lbl.size === 'lg' ? 5 : 3.5;
  ctx.strokeStyle = 'rgba(8, 10, 12, 0.88)';
  ctx.lineJoin = 'round';
  ctx.strokeText(lbl.text, 0, 0);
  if (lbl.tone === 'brass') ctx.fillStyle = '#dfc07b';
  else if (lbl.tone === 'faction' && lbl.faction)
    ctx.fillStyle = FACTIONS[lbl.faction].colorHighlight;
  else ctx.fillStyle = '#f5f0e5';
  ctx.fillText(lbl.text, 0, 0);

  if (lbl.subtext) {
    ctx.font = `italic ${Math.max(11, Math.round(fontSize * 0.62))}px "Source Serif 4", Georgia, serif`;
    ctx.lineWidth = 3;
    ctx.strokeText(lbl.subtext, 0, fontSize * 0.82);
    ctx.fillStyle = '#cbc2ae';
    ctx.fillText(lbl.subtext, 0, fontSize * 0.82);
  }

  if (selected) {
    const metrics = ctx.measureText(lbl.text);
    const pad = 8;
    ctx.strokeStyle = '#dfc07b';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(
      -metrics.width / 2 - pad,
      -fontSize / 2 - pad * 0.6,
      metrics.width + pad * 2,
      fontSize + pad * 1.2
    );
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawHistoricalLabels(ctx: CanvasRenderingContext2D, preset: BattleScene['mapPreset']): void {
  const places = getHistoricalPlaces(preset);
  if (places.length === 0) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  for (const pl of places) {
    ctx.save();
    ctx.translate(pl.x, pl.y);
    if (pl.angle) ctx.rotate(pl.angle);

    if (pl.kind === 'major') {
      const text = pl.name.toUpperCase();
      ctx.font = `700 22px "Cinzel", Georgia, serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(14, 13, 10, 0.85)';
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = '#f2ead6';
      ctx.fillText(text, 0, 0);
    } else if (pl.kind === 'wood') {
      ctx.font = `italic 600 19px "Source Serif 4", Georgia, serif`;
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = 'rgba(12, 16, 10, 0.82)';
      ctx.strokeText(pl.name, 0, 0);
      ctx.fillStyle = 'rgba(218, 224, 198, 0.88)';
      ctx.fillText(pl.name, 0, 0);
    } else if (pl.kind === 'ridge') {
      ctx.font = `italic 500 18px "Source Serif 4", Georgia, serif`;
      ctx.fillStyle = 'rgba(42, 36, 22, 0.58)';
      ctx.fillText(pl.name, 0, 0);
    } else if (pl.kind === 'road') {
      ctx.font = `italic 500 16px "Source Serif 4", Georgia, serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(18, 16, 12, 0.65)';
      ctx.strokeText(pl.name, 0, 0);
      ctx.fillStyle = 'rgba(232, 222, 196, 0.82)';
      ctx.fillText(pl.name, 0, 0);
    } else {
      const text = pl.italic ? pl.name : pl.name.toUpperCase();
      ctx.font = pl.italic
        ? `italic 600 16.5px "Source Serif 4", Georgia, serif`
        : `600 16px "Cinzel", Georgia, serif`;
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = 'rgba(14, 13, 10, 0.82)';
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = '#ece3ce';
      ctx.fillText(text, 0, 0);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  effects: EffectsEngine,
  showSmoke: boolean
): void {
  // Arcing solid iron roundshot projectiles with subtle vapor/air wake
  for (const pr of effects.projectiles) {
    const t = Math.max(0, Math.min(1, pr.age / pr.duration));
    const gx = pr.x0 + (pr.x1 - pr.x0) * t;
    const gy = pr.y0 + (pr.y1 - pr.y0) * t;
    const arc = Math.sin(t * Math.PI) * pr.arcHeight;
    const py = gy - arc;

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(gx, gy, 2.8, 1.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();

    // Subtle wispy pale smoke/air displacement trail (not a bright laser beam)
    const pt = Math.max(0, t - 0.14);
    const tx = pr.x0 + (pr.x1 - pr.x0) * pt;
    const ty = pr.y0 + (pr.y1 - pr.y0) * pt - Math.sin(pt * Math.PI) * pr.arcHeight;
    const grad = ctx.createLinearGradient(tx, ty, gx, py);
    grad.addColorStop(0, 'rgba(225, 222, 212, 0)');
    grad.addColorStop(1, 'rgba(235, 232, 224, 0.42)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(gx, py);
    ctx.stroke();

    // Dark iron cannonball with subtle sunlit rim
    ctx.beginPath();
    ctx.arc(gx, py, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#181715';
    ctx.fill();
    ctx.fillStyle = 'rgba(218, 210, 195, 0.65)';
    ctx.beginPath();
    ctx.arc(gx - 0.7, py - 0.7, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of effects.particles) {
    if (p.age < 0) continue;
    if (!showSmoke && (p.kind === 'smoke' || p.kind === 'darkSmoke' || p.kind === 'dust')) {
      continue;
    }
    const t = p.age / p.life;
    const size = p.size + (p.endSize - p.size) * t;
    let a = p.alpha;
    if (p.kind === 'smoke' || p.kind === 'darkSmoke' || p.kind === 'dust') {
      const fadeIn = Math.min(1, t * 7);
      const fadeOut = Math.pow(1 - t, 1.45);
      a = p.alpha * fadeIn * fadeOut;
    } else {
      a = p.alpha * (1 - t);
    }
    if (a <= 0.01) continue;

    ctx.save();
    ctx.globalAlpha = a;

    if (p.kind === 'muzzleCone') {
      // Realistic directional black-powder muzzle blast flame tongue
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      const len = (p.length ?? 28) * (0.72 + 0.35 * (1 - t));
      const halfW = size * (1 - t * 0.35);

      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, '#fffce8');
      g.addColorStop(0.28, '#ffd26a');
      g.addColorStop(0.7, p.color);
      g.addColorStop(1, 'rgba(255, 92, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -halfW * 0.38);
      ctx.quadraticCurveTo(len * 0.42, -halfW, len, 0);
      ctx.quadraticCurveTo(len * 0.42, halfW, 0, halfW * 0.38);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'flash' || p.kind === 'flame') {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
      g.addColorStop(0, '#fff9e6');
      g.addColorStop(0.42, p.color);
      g.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'smoke' || p.kind === 'darkSmoke' || p.kind === 'dust') {
      const g = ctx.createRadialGradient(p.x, p.y, size * 0.08, p.x, p.y, size);
      g.addColorStop(0, p.color);
      g.addColorStop(0.62, p.color);
      g.addColorStop(1, 'rgba(180, 175, 165, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.8, 2.2 * (1 - t));
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export interface RenderOverlayState {
  activeTool: ToolId;
  placement: PlacementConfig;
  hoverWorld: { x: number; y: number } | null;
  dragStartWorld: { x: number; y: number } | null;
  marquee: { x1: number; y1: number; x2: number; y2: number } | null;
  selection: Selection | null;
  hideGizmos?: boolean;
  rightOrientPreview?: {
    units: BattleUnit[];
    arrowFrom: { x: number; y: number };
    arrowTo: { x: number; y: number };
    inPlace: boolean;
  } | null;
  captionOverlay?: { timeLabel: string; title: string; caption: string } | null;
  battleClock?: {
    minutes: number;
    timeText: string;
    subLabel?: string;
    paused?: boolean;
  } | null;
}

export function renderBattleCanvas(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scene: BattleScene,
  terrain: TerrainCache,
  effects: EffectsEngine,
  camera: CameraState,
  layers: MapLayers,
  time: number,
  overlay: RenderOverlayState
): void {
  // Deep obsidian surrounding backdrop
  ctx.fillStyle = '#090a0c';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // 1. Base painted terrain or custom uploaded map image
  const customImg = scene.customMapUrl ? getCachedImage(scene.customMapUrl) : null;
  if (customImg) {
    ctx.drawImage(customImg, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  } else {
    ctx.drawImage(terrain.base, 0, 0);
  }

  // 2. Topographic contour lines
  if (layers.contours && !customImg) {
    ctx.drawImage(terrain.contours, 0, 0);
  }

  // 3. Optional subtle tactical grid
  if (layers.grid) {
    ctx.save();
    ctx.strokeStyle =
      scene.mapPreset === 'briefing'
        ? 'rgba(200, 166, 94, 0.14)'
        : 'rgba(20, 18, 12, 0.18)';
    ctx.lineWidth = 1 / Math.max(0.5, camera.zoom);
    for (let x = 0; x <= WORLD_WIDTH; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= WORLD_HEIGHT; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Persistent ground decals (blood, craters, scorch)
  if (layers.blood) {
    ctx.drawImage(effects.decalCanvas, 0, 0);
  }

  // 5. Historical battlefield place names (Waterloo, Quatre Bras, Ligny)
  if (
    layers.labels &&
    (scene.mapPreset === 'waterloo' ||
      scene.mapPreset === 'quatre_bras' ||
      scene.mapPreset === 'ligny') &&
    !customImg
  ) {
    drawHistoricalLabels(ctx, scene.mapPreset);
  }

  const selIds = new Set(overlay.selection?.ids ?? []);
  const selKind = overlay.selection?.kind;

  // 6. Animated curved maneuver arrows
  if (layers.arrows) {
    for (const ar of scene.arrows) {
      drawArrow(
        ctx,
        ar,
        !overlay.hideGizmos && selKind === 'arrow' && selIds.has(ar.id),
        time
      );
    }
  }

  // 7. Burning building ground ember glow
  for (const b of scene.burnSites) {
    const flick = 0.8 + 0.25 * Math.sin(time * 13 + b.x);
    const r = 24 * b.intensity * flick;
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
    g.addColorStop(0, 'rgba(255, 118, 28, 0.65)');
    g.addColorStop(0.5, 'rgba(180, 42, 10, 0.25)');
    g.addColorStop(1, 'rgba(180, 42, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Units (render non-selected first, selected on top)
  const showUnitLabels = layers.labels && camera.zoom >= 0.5;
  for (const u of scene.units) {
    if (selKind === 'unit' && selIds.has(u.id)) continue;
    drawUnit(ctx, u, false, time, showUnitLabels, scene.units);
  }
  for (const u of scene.units) {
    if (selKind === 'unit' && selIds.has(u.id)) {
      drawUnit(ctx, u, !overlay.hideGizmos, time, showUnitLabels, scene.units);
    }
  }

  // 9. Waving historical flags
  if (layers.flags) {
    for (const fl of scene.flags) {
      drawFlag(
        ctx,
        fl,
        !overlay.hideGizmos && selKind === 'flag' && selIds.has(fl.id),
        time
      );
    }
  }

  // 10. Custom map labels
  for (const lbl of scene.labels) {
    drawCustomLabel(
      ctx,
      lbl,
      !overlay.hideGizmos && selKind === 'label' && selIds.has(lbl.id)
    );
  }

  // 11. Live VFX particles (flashes, arcing shot, drifting smoke, dust)
  drawParticles(ctx, effects, layers.smoke);

  // 12. Commander portraits (rendered crisp above smoke for documentary clarity)
  if (layers.portraits) {
    for (const pt of scene.portraits) {
      drawPortrait(
        ctx,
        pt,
        !overlay.hideGizmos && selKind === 'portrait' && selIds.has(pt.id)
      );
    }
  }

  // 13. Placement & drag previews
  if (!overlay.hideGizmos) {
    if (overlay.activeTool === 'unit' && overlay.hoverWorld) {
      const origin = overlay.dragStartWorld ?? overlay.hoverWorld;
      const angle =
        overlay.dragStartWorld &&
        Math.hypot(
          overlay.hoverWorld.x - overlay.dragStartWorld.x,
          overlay.hoverWorld.y - overlay.dragStartWorld.y
        ) > 10
          ? Math.atan2(
              overlay.hoverWorld.y - overlay.dragStartWorld.y,
              overlay.hoverWorld.x - overlay.dragStartWorld.x
            )
          : overlay.placement.faction === 'france'
            ? -Math.PI / 2
            : Math.PI / 2;

      const ghost: BattleUnit = {
        id: 'ghost',
        name: '',
        corps: '',
        division: '',
        faction: overlay.placement.faction,
        type: overlay.placement.unitType,
        formation: overlay.placement.formation,
        scale: overlay.placement.scale,
        guns: overlay.placement.guns,
        x: origin.x,
        y: origin.y,
        angle,
        strength: 1000,
        maxStrength: 1000,
        morale: 100,
        status: 'steady',
      };
      drawUnit(ctx, ghost, false, time, false, undefined, true);
    }

    if (
      overlay.activeTool === 'arrow' &&
      overlay.dragStartWorld &&
      overlay.hoverWorld
    ) {
      const s = overlay.dragStartWorld;
      const e = overlay.hoverWorld;
      const mx = (s.x + e.x) / 2;
      const my = (s.y + e.y) / 2;
      const dx = e.x - s.x;
      const dy = e.y - s.y;
      // Subtle graceful default bend
      const preview: BattleArrow = {
        id: 'preview',
        faction: overlay.placement.faction,
        style: overlay.placement.arrowStyle,
        x1: s.x,
        y1: s.y,
        cx: mx - dy * 0.14,
        cy: my + dx * 0.14,
        x2: e.x,
        y2: e.y,
        width: overlay.placement.arrowWidth,
        opacity: 0.72,
        progress: 1,
      };
      drawArrow(ctx, preview, false, time);
    }

    if (
      overlay.activeTool === 'effect' &&
      overlay.hoverWorld
    ) {
      const brush = overlay.placement.effectBrush;
      if (overlay.dragStartWorld && (brush === 'cannon' || brush === 'volley')) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = brush === 'cannon' ? '#ffbe55' : '#fff0b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(overlay.dragStartWorld.x, overlay.dragStartWorld.y);
        ctx.lineTo(overlay.hoverWorld.x, overlay.hoverWorld.y);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle =
          brush === 'blood'
            ? 'rgba(184, 38, 42, 0.8)'
            : brush === 'eraser'
              ? 'rgba(241, 236, 225, 0.8)'
              : 'rgba(223, 192, 123, 0.72)';
        ctx.lineWidth = 1.6 / Math.max(0.5, camera.zoom);
        ctx.beginPath();
        ctx.arc(
          overlay.hoverWorld.x,
          overlay.hoverWorld.y,
          overlay.placement.brushSize,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    if (overlay.rightOrientPreview) {
      const ro = overlay.rightOrientPreview;
      for (const gu of ro.units) {
        drawUnit(ctx, gu, false, time, false, undefined, true);
      }
      const dx = ro.arrowTo.x - ro.arrowFrom.x;
      const dy = ro.arrowTo.y - ro.arrowFrom.y;
      const len = Math.hypot(dx, dy);
      if (len > 6) {
        const ang = Math.atan2(dy, dx);
        ctx.save();
        ctx.strokeStyle = '#dfc07b';
        ctx.lineWidth = 2.2 / Math.max(0.5, camera.zoom);
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(ro.arrowFrom.x, ro.arrowFrom.y);
        ctx.lineTo(ro.arrowTo.x, ro.arrowTo.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.translate(ro.arrowTo.x, ro.arrowTo.y);
        ctx.rotate(ang);
        const hs = 9 / Math.max(0.5, camera.zoom);
        ctx.fillStyle = '#dfc07b';
        ctx.beginPath();
        ctx.moveTo(hs * 0.6, 0);
        ctx.lineTo(-hs, -hs * 0.65);
        ctx.lineTo(-hs * 0.65, 0);
        ctx.lineTo(-hs, hs * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    if (overlay.marquee) {
      const m = overlay.marquee;
      const x = Math.min(m.x1, m.x2);
      const y = Math.min(m.y1, m.y2);
      const w = Math.abs(m.x2 - m.x1);
      const h = Math.abs(m.y2 - m.y1);
      ctx.save();
      ctx.fillStyle = 'rgba(200, 166, 94, 0.14)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#dfc07b';
      ctx.lineWidth = 1.4 / Math.max(0.5, camera.zoom);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }
  }

  ctx.restore(); // end world transform

  // 14. Screen-space 1815 Waterloo rain streaks
  if (layers.rain) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const r of effects.rain) {
      const sx = r.x * viewW;
      const sy = r.y * viewH;
      ctx.strokeStyle = `rgba(208, 218, 224, ${r.alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - r.len * 0.22, sy + r.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 15. Soft cinematic documentary vignette
  if (layers.vignette) {
    const vig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      Math.min(viewW, viewH) * 0.36,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.74
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,5,7,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // 16. Optional burned-in documentary lower-third caption (used in video export)
  if (overlay.captionOverlay) {
    const { timeLabel, title, caption } = overlay.captionOverlay;
    ctx.save();
    const boxW = Math.min(viewW * 0.78, 860);
    const boxX = (viewW - boxW) / 2;
    const boxY = viewH - 122;
    const bg = ctx.createLinearGradient(0, boxY - 14, 0, viewH - 18);
    bg.addColorStop(0, 'rgba(8, 9, 11, 0)');
    bg.addColorStop(0.28, 'rgba(8, 9, 11, 0.82)');
    bg.addColorStop(1, 'rgba(8, 9, 11, 0.94)');
    ctx.fillStyle = bg;
    ctx.fillRect(boxX - 24, boxY - 14, boxW + 48, 118);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#dfc07b';
    ctx.font = '600 16px "Cinzel", Georgia, serif';
    ctx.fillText(`${timeLabel}  ·  ${title}`.toUpperCase(), viewW / 2, boxY + 18);

    ctx.fillStyle = '#f4efe4';
    ctx.font = '16px "Source Serif 4", Georgia, serif';
    const words = caption.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > boxW - 24 && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line, viewW / 2, boxY + 46 + idx * 22);
    });
    ctx.restore();
  }

  // 17. Battle Clock plaque on right side of screen (visible in Simulate & Recording)
  if (overlay.battleClock) {
    const { minutes, timeText, subLabel, paused } = overlay.battleClock;
    ctx.save();
    const cardW = 148;
    const cardH = 56;
    const cx = viewW - cardW - 18;
    const cy = 18;

    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = 'rgba(11, 13, 17, 0.9)';
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(200, 166, 94, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(cx, cy, cardW, cardH);

    // Top thin brass accent bar
    ctx.fillStyle = '#c8a65e';
    ctx.fillRect(cx, cy, cardW, 2);

    // Analog pocket-watch dial on the left side of the card
    const dialX = cx + 26;
    const dialY = cy + cardH / 2 + 1;
    const dialR = 14;
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2);
    ctx.fillStyle = '#14171d';
    ctx.fill();
    ctx.strokeStyle = '#c8a65e';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hour & minute ticks
    for (let i = 0; i < 4; i++) {
      const ta = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(dialX + Math.cos(ta) * (dialR - 3), dialY + Math.sin(ta) * (dialR - 3));
      ctx.lineTo(dialX + Math.cos(ta) * (dialR - 1), dialY + Math.sin(ta) * (dialR - 1));
      ctx.strokeStyle = '#e5cf9c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    const hrs = (minutes / 60) % 12;
    const mins = minutes % 60;
    const hrAng = -Math.PI / 2 + (hrs / 12) * Math.PI * 2;
    const minAng = -Math.PI / 2 + (mins / 60) * Math.PI * 2;

    // Hour hand
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(hrAng) * (dialR * 0.52), dialY + Math.sin(hrAng) * (dialR * 0.52));
    ctx.strokeStyle = '#f3ede0';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Minute hand
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(minAng) * (dialR * 0.78), dialY + Math.sin(minAng) * (dialR * 0.78));
    ctx.strokeStyle = '#dfc07b';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Center pin
    ctx.beginPath();
    ctx.arc(dialX, dialY, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#c8a65e';
    ctx.fill();

    // Digital battle time & date/status
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6f1e6';
    ctx.font = '600 20px "IBM Plex Mono", monospace';
    ctx.fillText(timeText, cx + 49, cy + 23);

    ctx.fillStyle = paused ? '#e88b87' : '#b7ad98';
    ctx.font = '600 9.5px "Cinzel", Georgia, serif';
    ctx.fillText(
      paused ? 'PAUSED · SPACE' : (subLabel ?? '18 JUNE 1815').toUpperCase(),
      cx + 49,
      cy + 42
    );
    ctx.restore();
  }
}

/** Hit-testing in reverse render order (topmost interactive element first) */
export type HitResult =
  | { type: 'rotateHandle'; unitId: string }
  | { type: 'arrowHandle'; arrowId: string; handle: 'start' | 'ctrl' | 'end' }
  | { type: 'portrait'; id: string }
  | { type: 'label'; id: string }
  | { type: 'flag'; id: string }
  | { type: 'unit'; id: string }
  | { type: 'arrow'; id: string }
  | null;

export function hitTestScene(
  wx: number,
  wy: number,
  scene: BattleScene,
  layers: MapLayers,
  selection: Selection | null,
  zoom: number
): HitResult {
  const handleTol = Math.max(9, 11 / Math.max(0.45, zoom));

  // Selected gizmo handles first
  if (selection?.kind === 'unit' && selection.ids.length === 1) {
    const u = scene.units.find((item) => item.id === selection.ids[0]);
    if (u) {
      const rh = getRotateHandlePos(u);
      if (Math.hypot(wx - rh.x, wy - rh.y) <= handleTol) {
        return { type: 'rotateHandle', unitId: u.id };
      }
    }
  }
  if (selection?.kind === 'arrow' && selection.ids.length === 1) {
    const ar = scene.arrows.find((item) => item.id === selection.ids[0]);
    if (ar) {
      if (Math.hypot(wx - ar.x1, wy - ar.y1) <= handleTol) {
        return { type: 'arrowHandle', arrowId: ar.id, handle: 'start' };
      }
      if (Math.hypot(wx - ar.cx, wy - ar.cy) <= handleTol) {
        return { type: 'arrowHandle', arrowId: ar.id, handle: 'ctrl' };
      }
      if (Math.hypot(wx - ar.x2, wy - ar.y2) <= handleTol) {
        return { type: 'arrowHandle', arrowId: ar.id, handle: 'end' };
      }
    }
  }

  // Portraits
  if (layers.portraits) {
    for (let i = scene.portraits.length - 1; i >= 0; i--) {
      const p = scene.portraits[i];
      if (p.visible === false) continue;
      const { w, h } = getPortraitBounds(p);
      if (Math.abs(wx - p.x) <= w / 2 + 4 && Math.abs(wy - p.y) <= h / 2 + 4) {
        return { type: 'portrait', id: p.id };
      }
    }
  }

  // Custom labels
  for (let i = scene.labels.length - 1; i >= 0; i--) {
    const l = scene.labels[i];
    const halfW = Math.max(40, l.text.length * (l.size === 'lg' ? 10 : l.size === 'md' ? 6 : 4.5));
    const halfH = l.size === 'lg' ? 20 : l.size === 'md' ? 14 : 11;
    if (Math.abs(wx - l.x) <= halfW && Math.abs(wy - l.y) <= halfH) {
      return { type: 'label', id: l.id };
    }
  }

  // Flags
  if (layers.flags) {
    for (let i = scene.flags.length - 1; i >= 0; i--) {
      const fl = scene.flags[i];
      const s = fl.scale || 1;
      if (wx >= fl.x - 14 && wx <= fl.x + 52 * s && wy >= fl.y - 76 * s && wy <= fl.y + 10) {
        return { type: 'flag', id: fl.id };
      }
    }
  }

  // Units (oriented bounding box)
  for (let i = scene.units.length - 1; i >= 0; i--) {
    const u = scene.units[i];
    const fade = u.fadeOpacity ?? (u.strength <= 0 ? 0 : 1);
    if (u.visible === false || fade <= 0.08) continue;
    const { w, h } = getUnitDimensions(u);
    const dx = wx - u.x;
    const dy = wy - u.y;
    const c = Math.cos(-(u.angle + Math.PI / 2));
    const s = Math.sin(-(u.angle + Math.PI / 2));
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const pad = 6;
    if (Math.abs(lx) <= w / 2 + pad && Math.abs(ly) <= h / 2 + pad) {
      return { type: 'unit', id: u.id };
    }
  }

  // Arrows (distance to sampled curve)
  if (layers.arrows) {
    for (let i = scene.arrows.length - 1; i >= 0; i--) {
      const ar = scene.arrows[i];
      const tol = Math.max(12, ar.width * 0.75);
      for (let k = 0; k <= 18; k++) {
        const pt = quadPoint(ar.x1, ar.y1, ar.cx, ar.cy, ar.x2, ar.y2, k / 18);
        if (Math.hypot(wx - pt.x, wy - pt.y) <= tol) {
          return { type: 'arrow', id: ar.id };
        }
      }
    }
  }

  return null;
}

/** Trigger a visual/audio volley, cannon salvo, or close-range canister blast directly from a unit */
export function fireUnitWeapons(
  u: BattleUnit,
  effects: EffectsEngine,
  target?: { x: number; y: number },
  onImpact?: (x: number, y: number) => void,
  playSound?: (kind: 'cannon' | 'volley') => void
): void {
  // Cavalry never fires unless it is Dragoons
  if (isCavalryType(u.type) && !isDragoonUnit(u)) return;
  if (u.type === 'hq') return;

  const { w } = getUnitDimensions(u);
  const cos = Math.cos(u.angle);
  const sin = Math.sin(u.angle);
  const px = -sin; // perpendicular along unit front
  const py = cos;
  u.flashTimer = 0.85;

  if (u.type === 'artillery') {
    const guns = Math.max(2, Math.min(5, Math.round((u.guns ?? 6) / 2)));
    const dist = target ? Math.hypot(target.x - u.x, target.y - u.y) : Infinity;
    const useCanister = dist <= 270;
    for (let i = 0; i < guns; i++) {
      const frac = guns === 1 ? 0 : (i + 0.5) / guns - 0.5;
      const gx = u.x + px * (frac * w) + cos * 11;
      const gy = u.y + py * (frac * w) + sin * 11;
      const tx = target ? target.x + (Math.random() - 0.5) * 32 : u.x + cos * 280;
      const ty = target ? target.y + (Math.random() - 0.5) * 32 : u.y + sin * 280;
      if (useCanister) {
        effects.spawnCanisterShot(gx, gy, u.angle, 0.92, tx, ty, i === 0 ? onImpact : undefined);
      } else {
        effects.spawnCannonFire(gx, gy, u.angle, tx, ty, 0.85, i === 0 ? onImpact : undefined);
      }
    }
    if (playSound) playSound('cannon');
  } else {
    const half = u.formation === 'square' ? w * 0.42 : w * 0.46;
    const fx = u.x + cos * 10;
    const fy = u.y + sin * 10;
    effects.spawnMusketVolley(
      fx - px * half,
      fy - py * half,
      fx + px * half,
      fy + py * half,
      u.angle,
      1
    );
    if (playSound) playSound('volley');
  }
}
