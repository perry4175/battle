import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type MapPresetId,
} from '../types/battle';

/** Deterministic mulberry32 PRNG */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

interface HillGaussian {
  x: number;
  y: number;
  rx: number;
  ry: number;
  h: number;
  rot?: number;
}

const WATERLOO_HILLS: HillGaussian[] = [
  // Mont-Saint-Jean main ridge (Wellington's line)
  { x: 1080, y: 475, rx: 520, ry: 135, h: 0.52, rot: 0.04 },
  { x: 640, y: 465, rx: 320, ry: 140, h: 0.42, rot: -0.05 },
  { x: 1480, y: 505, rx: 310, ry: 120, h: 0.36, rot: 0.08 },
  // Slight northern plateau behind Mont-Saint-Jean
  { x: 1050, y: 210, rx: 680, ry: 190, h: 0.32 },
  // La Belle Alliance ridge (Napoleon's line)
  { x: 1180, y: 1015, rx: 480, ry: 135, h: 0.46, rot: 0.03 },
  // Grand Battery spur (slightly forward SE of La Haye Sainte)
  { x: 1420, y: 925, rx: 240, ry: 105, h: 0.32, rot: -0.1 },
  // French left spur south of Hougoumont (Mon Plaisir)
  { x: 690, y: 1020, rx: 300, ry: 140, h: 0.38, rot: -0.04 },
  // Rossomme heights (Napoleon's rear ridge)
  { x: 1220, y: 1295, rx: 520, ry: 170, h: 0.42 },
  // Gentle knoll near Hougoumont
  { x: 720, y: 785, rx: 140, ry: 95, h: 0.14 },
  // Braine-l'Alleud western heights
  { x: 250, y: 620, rx: 240, ry: 230, h: 0.36 },
  // Bois de Paris eastern plateau
  { x: 2140, y: 940, rx: 330, ry: 260, h: 0.36 },
  // Shallow central valley depression
  { x: 1130, y: 735, rx: 560, ry: 105, h: -0.28, rot: 0.04 },
  // Smohain stream hollow
  { x: 1770, y: 705, rx: 260, ry: 85, h: -0.34, rot: -0.08 },
  // Plancenoit hollow
  { x: 1710, y: 1165, rx: 200, ry: 105, h: -0.26, rot: 0.12 },
];

export function getElevation(
  x: number,
  y: number,
  preset: MapPresetId = 'waterloo'
): number {
  if (preset === 'briefing') return 0.5;
  if (preset === 'plains') {
    return (
      0.38 +
      0.24 * fbm(x / 520 + 3.1, y / 520 + 7.4, 3) +
      0.16 * Math.exp(-((y - 420) ** 2) / 90000) * Math.exp(-((x - 1150) ** 2) / 900000) +
      0.14 * Math.exp(-((y - 1080) ** 2) / 95000) * Math.exp(-((x - 1250) ** 2) / 900000)
    );
  }
  let h = 0.36;
  for (let i = 0; i < WATERLOO_HILLS.length; i++) {
    const g = WATERLOO_HILLS[i];
    const dx = x - g.x;
    const dy = y - g.y;
    let rx = dx;
    let ry = dy;
    if (g.rot) {
      const c = Math.cos(g.rot);
      const s = Math.sin(g.rot);
      rx = dx * c - dy * s;
      ry = dx * s + dy * c;
    }
    const d2 = (rx * rx) / (g.rx * g.rx) + (ry * ry) / (g.ry * g.ry);
    if (d2 < 6) {
      h += g.h * Math.exp(-d2);
    }
  }
  h += (fbm(x / 290 + 1.7, y / 290 + 4.3, 4) - 0.5) * 0.22;
  return Math.max(0.05, Math.min(1.0, h));
}

export interface HistoricalPlace {
  name: string;
  x: number;
  y: number;
  kind: 'major' | 'farm' | 'wood' | 'ridge' | 'road';
  italic?: boolean;
  angle?: number;
}

export const WATERLOO_PLACES: HistoricalPlace[] = [
  { name: 'WATERLOO', x: 1055, y: 82, kind: 'major' },
  { name: 'Mont-Saint-Jean', x: 1085, y: 248, kind: 'major' },
  { name: "Braine-l'Alleud", x: 265, y: 558, kind: 'major' },
  { name: 'Merbe-Braine', x: 642, y: 408, kind: 'farm' },
  { name: 'Château d’Hougoumont', x: 720, y: 726, kind: 'farm' },
  { name: 'La Haye Sainte', x: 1036, y: 690, kind: 'farm' },
  { name: 'Sandpit', x: 1205, y: 668, kind: 'farm', italic: true },
  { name: 'Papelotte', x: 1595, y: 676, kind: 'farm' },
  { name: 'La Haye', x: 1700, y: 692, kind: 'farm' },
  { name: 'Smohain', x: 1810, y: 650, kind: 'farm' },
  { name: 'Frischermont', x: 1840, y: 856, kind: 'farm' },
  { name: 'La Belle Alliance', x: 1278, y: 1044, kind: 'major' },
  { name: 'Mon Plaisir', x: 618, y: 1068, kind: 'farm' },
  { name: 'Plancenoit', x: 1660, y: 1196, kind: 'major' },
  { name: 'Rossomme', x: 1295, y: 1286, kind: 'farm' },
  { name: 'Le Caillou', x: 1308, y: 1432, kind: 'farm' },
  { name: 'Chapelle-St-Lambert', x: 2215, y: 648, kind: 'farm' },
  { name: 'Bois de Paris', x: 2115, y: 955, kind: 'wood', italic: true },
  { name: 'Forêt de Soignes', x: 1465, y: 118, kind: 'wood', italic: true },
  { name: 'Mont-Saint-Jean Ridge', x: 1320, y: 472, kind: 'ridge', italic: true },
  { name: 'Ohain Sunken Road', x: 895, y: 500, kind: 'road', italic: true, angle: 0.015 },
  { name: 'to Brussels', x: 1138, y: 42, kind: 'road', italic: true },
  { name: 'to Charleroi', x: 1278, y: 1472, kind: 'road', italic: true },
  { name: 'to Wavre', x: 2305, y: 476, kind: 'road', italic: true },
  { name: 'to Nivelles', x: 248, y: 1462, kind: 'road', italic: true },
  { name: 'Smohain Brook', x: 1995, y: 746, kind: 'road', italic: true, angle: -0.22 },
];

/** Agricultural field patches for painted Epic History TV documentary texture */
const WATERLOO_FIELDS: Array<{
  pts: Array<[number, number]>;
  color: string;
  angle: number;
  stripe: number;
}> = [
  {
    pts: [[820, 560], [1070, 550], [1075, 650], [835, 665]],
    color: 'rgba(156, 141, 79, 0.34)',
    angle: 0.08,
    stripe: 9,
  },
  {
    pts: [[840, 678], [1065, 670], [1085, 845], [860, 860]],
    color: 'rgba(130, 121, 69, 0.28)',
    angle: -0.04,
    stripe: 11,
  },
  {
    pts: [[1190, 540], [1480, 558], [1465, 680], [1180, 645]],
    color: 'rgba(164, 149, 84, 0.36)',
    angle: 0.12,
    stripe: 8,
  },
  {
    pts: [[1188, 695], [1515, 708], [1495, 855], [1205, 840]],
    color: 'rgba(143, 130, 74, 0.32)',
    angle: 0.05,
    stripe: 10,
  },
  {
    pts: [[1240, 865], [1590, 882], [1565, 1020], [1235, 1002]],
    color: 'rgba(162, 144, 80, 0.28)',
    angle: -0.08,
    stripe: 9,
  },
  {
    pts: [[830, 875], [1120, 868], [1140, 1018], [848, 1025]],
    color: 'rgba(150, 134, 76, 0.26)',
    angle: 0.16,
    stripe: 10,
  },
  {
    pts: [[460, 560], [720, 545], [705, 680], [450, 695]],
    color: 'rgba(144, 132, 76, 0.28)',
    angle: -0.1,
    stripe: 11,
  },
  {
    pts: [[380, 820], [600, 805], [585, 980], [360, 995]],
    color: 'rgba(132, 126, 72, 0.25)',
    angle: 0.2,
    stripe: 12,
  },
  {
    pts: [[820, 1065], [1155, 1060], [1170, 1235], [840, 1245]],
    color: 'rgba(145, 130, 74, 0.24)',
    angle: 0.03,
    stripe: 10,
  },
  {
    pts: [[1265, 1070], [1535, 1085], [1520, 1260], [1270, 1250]],
    color: 'rgba(154, 139, 78, 0.26)',
    angle: -0.05,
    stripe: 10,
  },
  {
    pts: [[1220, 290], [1600, 315], [1580, 470], [1200, 445]],
    color: 'rgba(158, 143, 82, 0.26)',
    angle: 0.14,
    stripe: 11,
  },
  {
    pts: [[640, 220], [980, 200], [995, 360], [660, 385]],
    color: 'rgba(146, 136, 78, 0.24)',
    angle: -0.09,
    stripe: 11,
  },
  {
    pts: [[1540, 820], [1760, 815], [1755, 1015], [1530, 1005]],
    color: 'rgba(138, 127, 72, 0.24)',
    angle: 0.1,
    stripe: 10,
  },
];

const WATERLOO_WOODS: Array<{
  pts: Array<[number, number]>;
  density: number;
  seed: number;
  dark?: boolean;
}> = [
  // Forêt de Soignes (far north)
  {
    pts: [
      [1180, -20], [1860, -20], [1820, 165], [1680, 205],
      [1520, 185], [1360, 210], [1240, 155], [1165, 90],
    ],
    density: 1.0,
    seed: 101,
    dark: true,
  },
  {
    pts: [[180, -20], [880, -20], [820, 125], [640, 155], [420, 135], [220, 160]],
    density: 0.9,
    seed: 102,
    dark: true,
  },
  // Hougoumont Wood (iconic southern wood behind the château)
  {
    pts: [
      [632, 810], [775, 808], [798, 868], [778, 932],
      [698, 946], [625, 916], [610, 858],
    ],
    density: 1.25,
    seed: 202,
  },
  // Bois de Paris (Prussian entry woodland)
  {
    pts: [
      [1945, 795], [2165, 760], [2335, 810], [2370, 1025],
      [2275, 1185], [2040, 1165], [1915, 1065], [1895, 915],
    ],
    density: 1.15,
    seed: 303,
    dark: true,
  },
  // Frischermont copse
  {
    pts: [[1865, 825], [1945, 810], [1960, 890], [1875, 905]],
    density: 1.0,
    seed: 404,
  },
  // Smohain / Papelotte hedge grove
  {
    pts: [[1725, 718], [1815, 710], [1825, 768], [1735, 774]],
    density: 0.9,
    seed: 405,
  },
  // Bois de Chantelet (SE near Plancenoit)
  {
    pts: [[1775, 1295], [2015, 1265], [2055, 1410], [1925, 1465], [1760, 1415]],
    density: 1.0,
    seed: 505,
  },
  // Western small woods near Braine-l'Alleud
  {
    pts: [[40, 320], [240, 300], [275, 445], [150, 490], [30, 450]],
    density: 0.95,
    seed: 606,
  },
  {
    pts: [[35, 840], [195, 815], [230, 995], [140, 1065], [25, 1020]],
    density: 0.9,
    seed: 607,
  },
  // NE small woods near Ohain
  {
    pts: [[1995, 195], [2290, 155], [2390, 310], [2265, 385], [2020, 350]],
    density: 0.95,
    seed: 707,
  },
  // Small copse near Plancenoit north-east
  {
    pts: [[1745, 1045], [1825, 1035], [1840, 1095], [1755, 1105]],
    density: 0.9,
    seed: 808,
  },
];

function traceSmoothPolygon(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  const n = pts.length;
  const startX = (pts[n - 1][0] + pts[0][0]) / 2;
  const startY = (pts[n - 1][1] + pts[0][1]) / 2;
  ctx.moveTo(startX, startY);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[(i + 1) % n];
    const midX = (p[0] + next[0]) / 2;
    const midY = (p[1] + next[1]) / 2;
    ctx.quadraticCurveTo(p[0], p[1], midX, midY);
  }
  ctx.closePath();
}

function pointInPolygon(
  x: number,
  y: number,
  pts: Array<[number, number]>
): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function tracePolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>
): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const xc = (pts[i][0] + pts[i + 1][0]) / 2;
    const yc = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
}

function drawWoodland(
  ctx: CanvasRenderingContext2D,
  wood: (typeof WATERLOO_WOODS)[number]
): void {
  const rand = mulberry32(wood.seed);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of wood.pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  // Soft cast ground shadow to SE
  ctx.save();
  ctx.translate(9, 11);
  traceSmoothPolygon(ctx, wood.pts);
  ctx.fillStyle = 'rgba(18, 22, 13, 0.36)';
  ctx.fill();
  ctx.restore();

  // Base woodland floor canopy
  traceSmoothPolygon(ctx, wood.pts);
  ctx.fillStyle = wood.dark ? '#2b3a24' : '#35462b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(20, 28, 15, 0.45)';
  ctx.stroke();

  // Layered painterly tree crowns
  const area = (maxX - minX) * (maxY - minY);
  const count = Math.floor((area / 420) * wood.density);
  const trees: Array<{ x: number; y: number; r: number; tone: number }> = [];
  for (let i = 0; i < count; i++) {
    const tx = minX + rand() * (maxX - minX);
    const ty = minY + rand() * (maxY - minY);
    if (!pointInPolygon(tx, ty, wood.pts)) continue;
    trees.push({
      x: tx,
      y: ty,
      r: 7 + rand() * 11,
      tone: rand(),
    });
  }

  // Dark underside crowns
  for (const t of trees) {
    ctx.beginPath();
    ctx.arc(t.x + 2.5, t.y + 3, t.r, 0, Math.PI * 2);
    ctx.fillStyle = wood.dark
      ? 'rgba(19, 27, 15, 0.55)'
      : 'rgba(24, 34, 19, 0.5)';
    ctx.fill();
  }

  // Mid canopy tufts
  const palette = wood.dark
    ? ['#314328', '#394d2e', '#2c3c24', '#405434']
    : ['#3c5031', '#475c38', '#35472a', '#4f653e'];
  for (const t of trees) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = palette[Math.floor(t.tone * palette.length)];
    ctx.fill();
  }

  // Sunlit NW crown highlights
  for (const t of trees) {
    if (t.tone < 0.35) continue;
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.28, t.y - t.r * 0.28, t.r * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = wood.dark
      ? 'rgba(98, 120, 74, 0.28)'
      : 'rgba(118, 139, 86, 0.34)';
    ctx.fill();
  }
}

function drawOrchard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(72, 92, 52, 0.48)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(42, 52, 32, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);
  const cols = Math.max(3, Math.floor(w / 14));
  const rows = Math.max(2, Math.floor(h / 14));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = x + ((c + 0.5) * w) / cols;
      const ty = y + ((r + 0.5) * h) / rows;
      ctx.beginPath();
      ctx.arc(tx + 1, ty + 1.5, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 28, 14, 0.45)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx, ty, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#4b6137';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx - 1, ty - 1, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#6c854e';
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBuildingRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle = 0,
  roofColor = '#9b4a34'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Shadow
  ctx.fillStyle = 'rgba(15, 16, 12, 0.52)';
  ctx.fillRect(-w / 2 + 2.5, -h / 2 + 3, w, h);
  // Stone base / roof
  ctx.fillStyle = roofColor;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  // Lit ridge highlight
  ctx.fillStyle = 'rgba(235, 192, 162, 0.25)';
  ctx.fillRect(-w / 2, -h / 2, w, h * 0.42);
  ctx.strokeStyle = '#2d1c15';
  ctx.lineWidth = 1;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawWaterlooBuildings(ctx: CanvasRenderingContext2D): void {
  // Château d'Hougoumont (walled farm + walled garden + orchard!)
  drawOrchard(ctx, 768, 742, 68, 56);
  // Walled formal garden
  ctx.save();
  ctx.fillStyle = '#738252';
  ctx.fillRect(720, 748, 46, 48);
  ctx.strokeStyle = '#c8beaa';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(720, 748, 46, 48);
  // Courtyard
  ctx.fillStyle = '#b9ae95';
  ctx.fillRect(674, 748, 46, 48);
  ctx.strokeStyle = '#403429';
  ctx.lineWidth = 2;
  ctx.strokeRect(674, 748, 46, 48);
  ctx.restore();
  drawBuildingRect(ctx, 697, 753, 42, 9, 0, '#9e4730');
  drawBuildingRect(ctx, 680, 774, 10, 38, 0, '#8d3f2a');
  drawBuildingRect(ctx, 714, 772, 11, 34, 0, '#a64d36');
  drawBuildingRect(ctx, 697, 791, 24, 9, 0, '#8d3f2a');

  // La Haye Sainte (walled quadrangle west of Brussels road)
  drawOrchard(ctx, 1094, 704, 34, 24);
  ctx.save();
  ctx.fillStyle = '#b9ae95';
  ctx.fillRect(1096, 672, 32, 30);
  ctx.strokeStyle = '#3b3026';
  ctx.lineWidth = 2;
  ctx.strokeRect(1096, 672, 32, 30);
  ctx.restore();
  drawBuildingRect(ctx, 1112, 676, 28, 7, 0, '#a14831');
  drawBuildingRect(ctx, 1100, 688, 7, 22, 0, '#8e3f2b');
  drawBuildingRect(ctx, 1124, 687, 7, 20, 0, '#9d4630');
  // Small sandpit east of road
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(1172, 668, 16, 11, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#b69f6f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 58, 34, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // La Belle Alliance
  drawBuildingRect(ctx, 1200, 1030, 18, 10, 0.04, '#a64e36');
  drawBuildingRect(ctx, 1203, 1044, 14, 9, 0.04, '#8c3f2b');
  drawBuildingRect(ctx, 1179, 1037, 11, 8, 0.04, '#9a4630');

  // Papelotte, La Haye, Smohain, Frischermont
  drawOrchard(ctx, 1582, 712, 30, 18);
  drawBuildingRect(ctx, 1596, 702, 22, 12, -0.05);
  drawBuildingRect(ctx, 1690, 714, 18, 10, 0.06);
  drawBuildingRect(ctx, 1702, 724, 13, 8, 0.06);
  drawBuildingRect(ctx, 1796, 678, 14, 9, -0.1);
  drawBuildingRect(ctx, 1815, 674, 12, 8, 0.08);
  drawBuildingRect(ctx, 1810, 689, 13, 8, 0);
  drawBuildingRect(ctx, 1836, 822, 20, 12, -0.12);
  drawBuildingRect(ctx, 1852, 834, 12, 8, 0.08);

  // Plancenoit village cluster (with church)
  const plancenoit: Array<[number, number, number, number, number]> = [
    [1640, 1130, 16, 9, 0.2],
    [1662, 1126, 14, 9, -0.1],
    [1682, 1138, 15, 9, 0.3],
    [1632, 1148, 14, 9, -0.15],
    [1675, 1158, 16, 10, 0.1],
    [1650, 1166, 14, 9, -0.05],
    [1622, 1164, 12, 8, 0.25],
    [1695, 1152, 12, 8, -0.2],
  ];
  for (const [bx, by, bw, bh, ba] of plancenoit) {
    drawBuildingRect(ctx, bx, by, bw, bh, ba);
  }
  // Plancenoit church steeple (slate roof)
  drawBuildingRect(ctx, 1656, 1145, 14, 18, 0.05, '#596370');
  drawBuildingRect(ctx, 1656, 1145, 7, 7, 0.05, '#d6ccb8');

  // Mont-Saint-Jean
  const msj: Array<[number, number, number, number, number]> = [
    [1066, 278, 18, 10, 0.05],
    [1100, 275, 16, 10, -0.04],
    [1072, 298, 22, 11, 0.02],
    [1106, 296, 15, 10, 0.08],
    [1086, 316, 16, 9, -0.05],
  ];
  for (const [bx, by, bw, bh, ba] of msj) {
    drawBuildingRect(ctx, bx, by, bw, bh, ba);
  }

  // Merbe-Braine
  drawBuildingRect(ctx, 648, 434, 15, 9, 0.1);
  drawBuildingRect(ctx, 668, 438, 14, 8, -0.08);
  drawBuildingRect(ctx, 656, 449, 13, 8, 0.04);

  // Braine-l'Alleud
  const braine: Array<[number, number, number, number, number]> = [
    [255, 594, 18, 10, 0.1],
    [278, 590, 16, 10, -0.05],
    [300, 600, 15, 9, 0.2],
    [262, 614, 16, 10, -0.1],
    [286, 616, 18, 10, 0.05],
    [274, 632, 15, 9, 0.12],
    [244, 610, 13, 8, -0.15],
  ];
  for (const [bx, by, bw, bh, ba] of braine) {
    drawBuildingRect(ctx, bx, by, bw, bh, ba);
  }

  // Mon Plaisir, Rossomme, Le Caillou
  drawBuildingRect(ctx, 642, 1034, 18, 10, -0.06);
  drawBuildingRect(ctx, 654, 1046, 12, 8, 0.1);
  drawBuildingRect(ctx, 1218, 1278, 19, 11, 0.03);
  drawBuildingRect(ctx, 1236, 1288, 12, 8, -0.05);
  drawBuildingRect(ctx, 1242, 1428, 18, 10, 0.04);
  drawBuildingRect(ctx, 1254, 1440, 12, 8, 0.04);
}

function drawWaterlooRoadsAndStreams(ctx: CanvasRenderingContext2D): void {
  // Smohain & Lasne streams
  const streams: Array<Array<[number, number]>> = [
    [[1545, 725], [1660, 718], [1765, 704], [1885, 745], [2020, 726], [2185, 690], [2410, 642]],
    [[1685, 1170], [1795, 1205], [1935, 1250], [2120, 1288], [2410, 1255]],
  ];
  for (const s of streams) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePolyline(ctx, s);
    ctx.strokeStyle = 'rgba(46, 62, 42, 0.45)';
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = '#4e6f7c';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 184, 198, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Country lanes / minor tracks
  const tracks: Array<Array<[number, number]>> = [
    // Hougoumont access lanes
    [[540, 690], [674, 754]],
    [[674, 796], [648, 1030]],
    [[800, 770], [950, 675], [1096, 682]],
    // Plancenoit lanes
    [[1204, 1046], [1395, 1095], [1635, 1142]],
    [[1668, 1148], [1875, 1120], [2040, 1015], [2200, 810], [2280, 680], [2410, 610]],
    [[1652, 1168], [1565, 1345], [1510, 1510]],
    [[1480, 535], [1588, 692], [1690, 710], [1830, 818], [1885, 960], [1685, 1132]],
    // Braine-l'Alleud lane
    [[275, 610], [510, 560], [655, 442], [900, 420], [1065, 315]],
  ];
  for (const t of tracks) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePolyline(ctx, t);
    ctx.strokeStyle = 'rgba(62, 50, 34, 0.5)';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = '#9c8a66';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  }

  // Ohain Sunken Road (distinct hedged/banked crest road)
  const ohain: Array<[number, number]> = [
    [-10, 520], [240, 512], [580, 506], [890, 508], [1124, 516],
    [1385, 530], [1615, 548], [1855, 562], [2120, 516], [2410, 476],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, ohain);
  ctx.strokeStyle = 'rgba(42, 48, 28, 0.65)';
  ctx.lineWidth = 11.5;
  ctx.stroke();
  ctx.strokeStyle = '#b19c73';
  ctx.lineWidth = 5;
  ctx.stroke();
  // Subtle hedge ticks along central stretch
  ctx.setLineDash([4, 9]);
  ctx.strokeStyle = 'rgba(38, 52, 26, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // Nivelles paved road (SW branch)
  const nivelles: Array<[number, number]> = [
    [1078, 326], [890, 470], [670, 610], [490, 745], [355, 985], [240, 1260], [148, 1510],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, nivelles);
  ctx.strokeStyle = 'rgba(54, 44, 30, 0.72)';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = '#c4b28a';
  ctx.lineWidth = 6.2;
  ctx.stroke();
  ctx.restore();

  // Brussels–Charleroi Chaussée (main cobbled highway)
  const brussels: Array<[number, number]> = [
    [1078, -10], [1086, 290], [1124, 516], [1142, 685],
    [1168, 865], [1190, 1035], [1210, 1278], [1232, 1510],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, brussels);
  ctx.strokeStyle = 'rgba(46, 37, 25, 0.78)';
  ctx.lineWidth = 14.5;
  ctx.stroke();
  ctx.strokeStyle = '#c9b78f';
  ctx.lineWidth = 8.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(228, 216, 188, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export interface TerrainCache {
  preset: MapPresetId;
  base: HTMLCanvasElement;
  contours: HTMLCanvasElement;
}

export function buildTerrainCache(preset: MapPresetId): TerrainCache {
  const base = document.createElement('canvas');
  base.width = WORLD_WIDTH;
  base.height = WORLD_HEIGHT;
  const ctx = base.getContext('2d')!;

  const contours = document.createElement('canvas');
  contours.width = WORLD_WIDTH;
  contours.height = WORLD_HEIGHT;
  const cCtx = contours.getContext('2d')!;

  if (preset === 'briefing') {
    // Dark obsidian documentary briefing board (matches La Grande Armée 1805 backdrop)
    const grad = ctx.createRadialGradient(
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.45,
      120,
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      WORLD_WIDTH * 0.72
    );
    grad.addColorStop(0, '#1f2124');
    grad.addColorStop(0.55, '#121316');
    grad.addColorStop(1, '#08090b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle soft amber documentary light mist
    const mist = ctx.createRadialGradient(
      WORLD_WIDTH * 0.46,
      WORLD_HEIGHT * 0.42,
      60,
      WORLD_WIDTH * 0.46,
      WORLD_HEIGHT * 0.42,
      780
    );
    mist.addColorStop(0, 'rgba(138, 108, 62, 0.14)');
    mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Delicate brass atlas grid lines on contour layer
    cCtx.strokeStyle = 'rgba(200, 166, 94, 0.08)';
    cCtx.lineWidth = 1;
    for (let x = 0; x <= WORLD_WIDTH; x += 120) {
      cCtx.beginPath();
      cCtx.moveTo(x, 0);
      cCtx.lineTo(x, WORLD_HEIGHT);
      cCtx.stroke();
    }
    for (let y = 0; y <= WORLD_HEIGHT; y += 120) {
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(WORLD_WIDTH, y);
      cCtx.stroke();
    }
    return { preset, base, contours };
  }

  // Compute low-res heightfield (480 x 300) for fast, crisp hillshading + contours
  const gw = 480;
  const gh = 300;
  const heights = new Float32Array(gw * gh);
  const scaleX = WORLD_WIDTH / gw;
  const scaleY = WORLD_HEIGHT / gh;

  for (let iy = 0; iy < gh; iy++) {
    const wy = (iy + 0.5) * scaleY;
    for (let ix = 0; ix < gw; ix++) {
      const wx = (ix + 0.5) * scaleX;
      heights[iy * gw + ix] = getElevation(wx, wy, preset);
    }
  }

  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = gw;
  shadeCanvas.height = gh;
  const sCtx = shadeCanvas.getContext('2d')!;
  const img = sCtx.createImageData(gw, gh);
  const data = img.data;

  const contSmall = document.createElement('canvas');
  contSmall.width = gw;
  contSmall.height = gh;
  const csCtx = contSmall.getContext('2d')!;
  const cImg = csCtx.createImageData(gw, gh);
  const cData = cImg.data;

  // NW directional sun for classical relief shading
  const lx = -0.62;
  const ly = -0.62;
  const lz = 0.48;
  const levels = preset === 'waterloo' ? 14 : 10;

  for (let iy = 0; iy < gh; iy++) {
    const ym = Math.max(0, iy - 1);
    const yp = Math.min(gh - 1, iy + 1);
    for (let ix = 0; ix < gw; ix++) {
      const xm = Math.max(0, ix - 1);
      const xp = Math.min(gw - 1, ix + 1);
      const h = heights[iy * gw + ix];
      const dhdx = (heights[iy * gw + xp] - heights[iy * gw + xm]) * 6.5;
      const dhdy = (heights[yp * gw + ix] - heights[ym * gw + ix]) * 6.5;

      // Normal vector
      let nx = -dhdx;
      let ny = -dhdy;
      let nz = 1;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const ndl = Math.max(0, nx * lx + ny * ly + nz * lz);
      const shade = 0.72 + ndl * 0.56;

      // Hypsometric olive-ochre Epic History TV palette
      let r: number;
      let g: number;
      let b: number;
      if (preset === 'waterloo') {
        if (h < 0.35) {
          const t = h / 0.35;
          r = 88 + t * 20;
          g = 96 + t * 24;
          b = 64 + t * 14;
        } else if (h < 0.65) {
          const t = (h - 0.35) / 0.3;
          r = 108 + t * 28;
          g = 120 + t * 18;
          b = 78 + t * 12;
        } else {
          const t = (h - 0.65) / 0.35;
          r = 136 + t * 26;
          g = 138 + t * 18;
          b = 90 + t * 14;
        }
      } else {
        const t = h;
        r = 104 + t * 38;
        g = 114 + t * 30;
        b = 76 + t * 22;
      }

      const idx = (iy * gw + ix) * 4;
      data[idx] = Math.min(255, Math.max(0, r * shade));
      data[idx + 1] = Math.min(255, Math.max(0, g * shade));
      data[idx + 2] = Math.min(255, Math.max(0, b * shade));
      data[idx + 3] = 255;

      // Crisp contour line check
      const band = Math.floor(h * levels);
      const bandR = Math.floor(heights[iy * gw + xp] * levels);
      const bandD = Math.floor(heights[yp * gw + ix] * levels);
      if (band !== bandR || band !== bandD) {
        const major = Math.max(band, bandR, bandD) % 3 === 0;
        cData[idx] = 52;
        cData[idx + 1] = 44;
        cData[idx + 2] = 28;
        cData[idx + 3] = major ? 96 : 46;
      }
    }
  }

  sCtx.putImageData(img, 0, 0);
  csCtx.putImageData(cImg, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(shadeCanvas, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  cCtx.imageSmoothingEnabled = true;
  cCtx.drawImage(contSmall, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Subtle organic canvas/parchment wash
  const rand = mulberry32(preset === 'waterloo' ? 1815 : 2025);
  for (let i = 0; i < 180; i++) {
    const x = rand() * WORLD_WIDTH;
    const y = rand() * WORLD_HEIGHT;
    const rad = 90 + rand() * 240;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const warm = rand() > 0.45;
    g.addColorStop(
      0,
      warm ? 'rgba(136, 118, 72, 0.065)' : 'rgba(42, 48, 30, 0.065)'
    );
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  if (preset === 'waterloo') {
    // Painted agricultural crop fields (wheat & rye strips)
    for (const f of WATERLOO_FIELDS) {
      ctx.save();
      traceSmoothPolygon(ctx, f.pts);
      ctx.fillStyle = f.color;
      ctx.fill();
      ctx.clip();

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const [px, py] of f.pts) {
        if (px < minX) minX = px;
        if (py < minY) minY = py;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
      }
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      ctx.translate(cx, cy);
      ctx.rotate(f.angle);
      ctx.strokeStyle = 'rgba(72, 64, 34, 0.13)';
      ctx.lineWidth = 1.4;
      const span = Math.max(maxX - minX, maxY - minY) + 80;
      for (let sy = -span / 2; sy <= span / 2; sy += f.stripe) {
        ctx.beginPath();
        ctx.moveTo(-span / 2, sy);
        ctx.lineTo(span / 2, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Damp muddy 1815 valley floor washes (famous rain-soaked Waterloo ground)
    const mudPatches: Array<[number, number, number, number]> = [
      [1005, 760, 190, 85],
      [1330, 775, 220, 95],
      [885, 815, 160, 75],
      [1520, 745, 145, 70],
      [1155, 795, 130, 65],
    ];
    for (const [mx, my, rx, ry] of mudPatches) {
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, ry / rx);
      const mg = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      mg.addColorStop(0, 'rgba(66, 52, 34, 0.24)');
      mg.addColorStop(1, 'rgba(66, 52, 34, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawWaterlooRoadsAndStreams(ctx);
    for (const wood of WATERLOO_WOODS) {
      drawWoodland(ctx, wood);
    }
    drawWaterlooBuildings(ctx);
  }

  // Fine tactile paper grain overlay (subtle tiling pattern)
  const grain = document.createElement('canvas');
  grain.width = 160;
  grain.height = 160;
  const gCtx = grain.getContext('2d')!;
  const gImg = gCtx.createImageData(160, 160);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 115 + Math.floor(rand() * 32);
    gImg.data[i] = v;
    gImg.data[i + 1] = v - 2;
    gImg.data[i + 2] = v - 8;
    gImg.data[i + 3] = 16;
  }
  gCtx.putImageData(gImg, 0, 0);
  const pat = ctx.createPattern(grain, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  // Subtle dark border edge inside world perimeter
  ctx.strokeStyle = 'rgba(18, 16, 12, 0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, WORLD_WIDTH - 8, WORLD_HEIGHT - 8);

  return { preset, base, contours };
}
