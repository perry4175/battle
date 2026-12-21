import {
  WORLD_HEIGHT,
  WORLD_SCALE,
  WORLD_WIDTH,
  type MapPresetId,
  type UrbanZone,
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

const S = WORLD_SCALE; // 4000 / 2400 = 1.66667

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
  { x: 1080 * S, y: 475 * S, rx: 520 * S, ry: 135 * S, h: 0.52, rot: 0.04 },
  { x: 640 * S, y: 465 * S, rx: 320 * S, ry: 140 * S, h: 0.42, rot: -0.05 },
  { x: 1480 * S, y: 505 * S, rx: 310 * S, ry: 120 * S, h: 0.36, rot: 0.08 },
  { x: 1050 * S, y: 210 * S, rx: 680 * S, ry: 190 * S, h: 0.32 },
  // La Belle Alliance ridge (Napoleon's line)
  { x: 1180 * S, y: 1015 * S, rx: 480 * S, ry: 135 * S, h: 0.46, rot: 0.03 },
  { x: 1420 * S, y: 925 * S, rx: 240 * S, ry: 105 * S, h: 0.32, rot: -0.1 },
  { x: 690 * S, y: 1020 * S, rx: 300 * S, ry: 140 * S, h: 0.38, rot: -0.04 },
  { x: 1220 * S, y: 1295 * S, rx: 520 * S, ry: 170 * S, h: 0.42 },
  { x: 720 * S, y: 785 * S, rx: 140 * S, ry: 95 * S, h: 0.14 },
  { x: 250 * S, y: 620 * S, rx: 240 * S, ry: 230 * S, h: 0.36 },
  { x: 2140 * S, y: 940 * S, rx: 330 * S, ry: 260 * S, h: 0.36 },
  { x: 1130 * S, y: 735 * S, rx: 560 * S, ry: 105 * S, h: -0.28, rot: 0.04 },
  { x: 1770 * S, y: 705 * S, rx: 260 * S, ry: 85 * S, h: -0.34, rot: -0.08 },
  { x: 1710 * S, y: 1165 * S, rx: 200 * S, ry: 105 * S, h: -0.26, rot: 0.12 },
];

const QUATRE_BRAS_HILLS: HillGaussian[] = [
  // Quatre Bras northern ridge & crossroads plateau
  { x: 2050, y: 780, rx: 780, ry: 260, h: 0.44, rot: -0.06 },
  { x: 1050, y: 720, rx: 540, ry: 280, h: 0.34, rot: 0.05 },
  { x: 3120, y: 920, rx: 580, ry: 240, h: 0.36, rot: -0.1 },
  // Frasnes southern heights (Ney's line)
  { x: 2120, y: 1890, rx: 860, ry: 300, h: 0.48, rot: 0.04 },
  { x: 1220, y: 1860, rx: 560, ry: 260, h: 0.34, rot: -0.05 },
  { x: 3080, y: 1740, rx: 520, ry: 250, h: 0.32, rot: 0.08 },
  // Shallow Gémioncourt stream hollow running SW–NE across center
  { x: 2050, y: 1380, rx: 1100, ry: 170, h: -0.28, rot: -0.08 },
  { x: 1350, y: 1280, rx: 460, ry: 260, h: 0.14 },
  // Piraumont eastern knoll
  { x: 3150, y: 1280, rx: 420, ry: 180, h: 0.24, rot: -0.12 },
];

const LIGNY_HILLS: HillGaussian[] = [
  // Brye–Bussy–Sombreffe northern plateau (Blücher's ridge)
  { x: 1620, y: 690, rx: 820, ry: 260, h: 0.5, rot: -0.04 },
  { x: 2820, y: 660, rx: 760, ry: 240, h: 0.44, rot: 0.05 },
  { x: 860, y: 740, rx: 480, ry: 220, h: 0.36, rot: 0.08 },
  // Fleurus–St-Amand southern heights (Napoleon's line)
  { x: 1860, y: 1920, rx: 920, ry: 310, h: 0.48, rot: -0.03 },
  { x: 960, y: 1840, rx: 540, ry: 260, h: 0.34, rot: 0.06 },
  { x: 3020, y: 1820, rx: 640, ry: 260, h: 0.38, rot: -0.08 },
  // Deep Ligne Brook valley cutting diagonally WSW -> ENE
  { x: 1920, y: 1290, rx: 1350, ry: 155, h: -0.36, rot: -0.12 },
  // Tongrinne / Balâtre eastern gentle plateau
  { x: 3420, y: 1180, rx: 440, ry: 260, h: 0.28 },
];

const BORODINO_HILLS: HillGaussian[] = [
  // Gorki Heights (Kutuzov HQ overlooking Kolocha)
  { x: 2650, y: 520, rx: 650, ry: 240, h: 0.45, rot: -0.06 },
  // Raevsky Redoubt Height (Central ridge - elevation 220)
  { x: 2350, y: 1050, rx: 550, ry: 260, h: 0.52, rot: 0.04 },
  // Semenovskoye ridge & Bagration Flèches
  { x: 2180, y: 1480, rx: 520, ry: 230, h: 0.46, rot: -0.05 },
  // Utitsa Mound (Tumulus commanding Old Smolensk Road)
  { x: 2200, y: 2150, rx: 320, ry: 200, h: 0.48, rot: 0.02 },
  // Shevardino knoll (western outpost)
  { x: 950, y: 1520, rx: 360, ry: 220, h: 0.38, rot: 0.08 },
  // Valuyevo heights (Napoleon's line & tent)
  { x: 750, y: 1100, rx: 600, ry: 300, h: 0.4, rot: -0.04 },
  // Kolocha River sunken valley
  { x: 1900, y: 600, rx: 1200, ry: 150, h: -0.38, rot: -0.06 },
  // Semenovsky (Kamionka) deep ravine
  { x: 2140, y: 1280, rx: 440, ry: 120, h: -0.34, rot: -0.22 },
  // Voina brook depression
  { x: 1640, y: 460, rx: 380, ry: 110, h: -0.26, rot: 0.1 },
];

function evalHills(x: number, y: number, hills: HillGaussian[], seedOff: number): number {
  let h = 0.36;
  for (let i = 0; i < hills.length; i++) {
    const g = hills[i];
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
  h += (fbm(x / (290 * S) + seedOff, y / (290 * S) + seedOff * 1.9, 4) - 0.5) * 0.2;
  return Math.max(0.05, Math.min(1.0, h));
}

export function getElevation(
  x: number,
  y: number,
  preset: MapPresetId = 'waterloo'
): number {
  if (preset === 'briefing') return 0.5;
  if (preset === 'plains') {
    return (
      0.38 +
      0.24 * fbm(x / (520 * S) + 3.1, y / (520 * S) + 7.4, 3) +
      0.16 *
        Math.exp(-((y - 420 * S) ** 2) / (90000 * S * S)) *
        Math.exp(-((x - 1150 * S) ** 2) / (900000 * S * S)) +
      0.14 *
        Math.exp(-((y - 1080 * S) ** 2) / (95000 * S * S)) *
        Math.exp(-((x - 1250 * S) ** 2) / (900000 * S * S))
    );
  }
  if (preset === 'quatre_bras') return evalHills(x, y, QUATRE_BRAS_HILLS, 4.1);
  if (preset === 'ligny') return evalHills(x, y, LIGNY_HILLS, 7.3);
  if (preset === 'borodino') return evalHills(x, y, BORODINO_HILLS, 5.7);
  return evalHills(x, y, WATERLOO_HILLS, 1.7);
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
  { name: 'WATERLOO', x: 1055 * S, y: 82 * S, kind: 'major' },
  { name: 'Mont-Saint-Jean', x: 1085 * S, y: 248 * S, kind: 'major' },
  { name: "Braine-l'Alleud", x: 265 * S, y: 558 * S, kind: 'major' },
  { name: 'Merbe-Braine', x: 642 * S, y: 408 * S, kind: 'farm' },
  { name: 'Château d’Hougoumont', x: 720 * S, y: 726 * S, kind: 'farm' },
  { name: 'La Haye Sainte', x: 1036 * S, y: 690 * S, kind: 'farm' },
  { name: 'Sandpit', x: 1205 * S, y: 668 * S, kind: 'farm', italic: true },
  { name: 'Papelotte', x: 1595 * S, y: 676 * S, kind: 'farm' },
  { name: 'La Haye', x: 1700 * S, y: 692 * S, kind: 'farm' },
  { name: 'Smohain', x: 1810 * S, y: 650 * S, kind: 'farm' },
  { name: 'Frischermont', x: 1840 * S, y: 856 * S, kind: 'farm' },
  { name: 'La Belle Alliance', x: 1278 * S, y: 1044 * S, kind: 'major' },
  { name: 'Mon Plaisir', x: 618 * S, y: 1068 * S, kind: 'farm' },
  { name: 'Plancenoit', x: 1660 * S, y: 1196 * S, kind: 'major' },
  { name: 'Rossomme', x: 1295 * S, y: 1286 * S, kind: 'farm' },
  { name: 'Le Caillou', x: 1308 * S, y: 1432 * S, kind: 'farm' },
  { name: 'Chapelle-St-Lambert', x: 2215 * S, y: 648 * S, kind: 'farm' },
  { name: 'Bois de Paris', x: 2115 * S, y: 955 * S, kind: 'wood', italic: true },
  { name: 'Forêt de Soignes', x: 1465 * S, y: 118 * S, kind: 'wood', italic: true },
  { name: 'Mont-Saint-Jean Ridge', x: 1320 * S, y: 472 * S, kind: 'ridge', italic: true },
  { name: 'Ohain Sunken Road', x: 895 * S, y: 500 * S, kind: 'road', italic: true, angle: 0.015 },
  { name: 'to Brussels', x: 1138 * S, y: 42 * S, kind: 'road', italic: true },
  { name: 'to Charleroi', x: 1278 * S, y: 1472 * S, kind: 'road', italic: true },
  { name: 'to Wavre', x: 2305 * S, y: 476 * S, kind: 'road', italic: true },
  { name: 'to Nivelles', x: 248 * S, y: 1462 * S, kind: 'road', italic: true },
  { name: 'Smohain Brook', x: 1995 * S, y: 746 * S, kind: 'road', italic: true, angle: -0.22 },
];

export const QUATRE_BRAS_PLACES: HistoricalPlace[] = [
  { name: 'QUATRE BRAS', x: 2040, y: 815, kind: 'major' },
  { name: 'Gémioncourt', x: 2115, y: 1415, kind: 'major' },
  { name: 'Frasnes', x: 2145, y: 2045, kind: 'major' },
  { name: 'Piraumont', x: 3060, y: 1210, kind: 'farm' },
  { name: 'Pierrepont', x: 1580, y: 1565, kind: 'farm' },
  { name: 'Grand Pierrepont', x: 1620, y: 1715, kind: 'farm' },
  { name: 'Bois de Bossu', x: 1455, y: 1185, kind: 'wood', italic: true },
  { name: 'Thyle', x: 2790, y: 875, kind: 'farm' },
  { name: 'Sart-Dames-Avelines', x: 3420, y: 1120, kind: 'farm' },
  { name: 'Materne Pond', x: 2380, y: 1265, kind: 'road', italic: true },
  { name: 'La Bergerie', x: 2140, y: 1665, kind: 'farm' },
  { name: 'to Brussels (Genappe)', x: 2060, y: 105, kind: 'road', italic: true },
  { name: 'to Nivelles', x: 295, y: 825, kind: 'road', italic: true },
  { name: 'to Namur & Ligny', x: 3690, y: 1055, kind: 'road', italic: true },
  { name: 'to Charleroi', x: 2180, y: 2415, kind: 'road', italic: true },
  { name: 'Gémioncourt Ridge', x: 2560, y: 1385, kind: 'ridge', italic: true },
];

export const LIGNY_PLACES: HistoricalPlace[] = [
  { name: 'SOMBREFFE', x: 2890, y: 580, kind: 'major' },
  { name: 'BRYE', x: 1465, y: 695, kind: 'major' },
  { name: 'ST-AMAND', x: 1195, y: 1275, kind: 'major' },
  { name: 'LIGNY', x: 1995, y: 1215, kind: 'major' },
  { name: 'FLEURUS', x: 1745, y: 2140, kind: 'major' },
  { name: 'Bussy Windmill', x: 1620, y: 895, kind: 'farm' },
  { name: 'St-Amand-la-Haye', x: 1125, y: 1455, kind: 'farm' },
  { name: 'La Haye', x: 1295, y: 1475, kind: 'farm' },
  { name: 'Wagnelée', x: 845, y: 1245, kind: 'farm' },
  { name: 'Boignée', x: 2665, y: 1185, kind: 'farm' },
  { name: 'Balâtre', x: 2955, y: 1265, kind: 'farm' },
  { name: 'Tongrinne', x: 2920, y: 985, kind: 'farm' },
  { name: 'Tongrenelle', x: 2710, y: 1040, kind: 'farm' },
  { name: 'Point du Jour', x: 3260, y: 885, kind: 'farm' },
  { name: 'Ligne Brook', x: 2345, y: 1165, kind: 'road', italic: true, angle: -0.2 },
  { name: 'to Quatre Bras', x: 320, y: 640, kind: 'road', italic: true },
  { name: 'to Wavre', x: 2960, y: 125, kind: 'road', italic: true },
  { name: 'to Namur', x: 3720, y: 1015, kind: 'road', italic: true },
  { name: 'to Charleroi', x: 1680, y: 2425, kind: 'road', italic: true },
];

export const BORODINO_PLACES: HistoricalPlace[] = [
  { name: 'BORODINO', x: 1720, y: 620, kind: 'major' },
  { name: 'Gorki (Kutuzov HQ)', x: 2650, y: 520, kind: 'major' },
  { name: 'Great Redoubt (Raevsky)', x: 2350, y: 1000, kind: 'major' },
  { name: 'Bagration Flèches', x: 2050, y: 1360, kind: 'major' },
  { name: 'Semenovskoye', x: 2420, y: 1460, kind: 'farm' },
  { name: 'Utitsa Mound', x: 2200, y: 2100, kind: 'ridge', italic: true },
  { name: 'Utitsa', x: 2380, y: 2210, kind: 'farm' },
  { name: 'Shevardino Redoubt', x: 950, y: 1520, kind: 'farm' },
  { name: 'Valuyevo (Napoleon HQ)', x: 740, y: 1060, kind: 'farm' },
  { name: 'Kolocha River', x: 1480, y: 610, kind: 'road', italic: true, angle: -0.05 },
  { name: 'Voina Brook', x: 1620, y: 460, kind: 'road', italic: true },
  { name: 'Semenovsky Ravine', x: 2140, y: 1240, kind: 'ridge', italic: true, angle: -0.2 },
  { name: 'Utitsa Forest', x: 1780, y: 1880, kind: 'wood', italic: true },
  { name: 'New Smolensk Road', x: 1150, y: 640, kind: 'road', italic: true },
  { name: 'Old Smolensk Road', x: 1250, y: 2210, kind: 'road', italic: true },
  { name: 'to Mozhaysk & Moscow', x: 3740, y: 480, kind: 'road', italic: true },
  { name: 'to Mozhaysk', x: 3720, y: 2180, kind: 'road', italic: true },
  { name: 'to Smolensk', x: 260, y: 660, kind: 'road', italic: true },
];

export function getHistoricalPlaces(preset: MapPresetId): HistoricalPlace[] {
  if (preset === 'quatre_bras') return QUATRE_BRAS_PLACES;
  if (preset === 'ligny') return LIGNY_PLACES;
  if (preset === 'waterloo') return WATERLOO_PLACES;
  if (preset === 'borodino') return BORODINO_PLACES;
  return [];
}

const WATERLOO_URBAN_ZONES: UrbanZone[] = [
  { id: 'hougoumont', name: 'Hougoumont', x: 702 * S, y: 772 * S, rx: 68 * S, ry: 52 * S, cover: 0.55 },
  { id: 'la-haye-sainte', name: 'La Haye Sainte', x: 1112 * S, y: 690 * S, rx: 46 * S, ry: 38 * S, cover: 0.55 },
  { id: 'plancenoit', name: 'Plancenoit', x: 1658 * S, y: 1152 * S, rx: 82 * S, ry: 60 * S, cover: 0.6 },
  { id: 'papelotte', name: 'Papelotte', x: 1598 * S, y: 704 * S, rx: 42 * S, ry: 32 * S, cover: 0.62 },
  { id: 'la-haye-w', name: 'La Haye', x: 1698 * S, y: 718 * S, rx: 40 * S, ry: 30 * S, cover: 0.64 },
  { id: 'smohain', name: 'Smohain', x: 1808 * S, y: 682 * S, rx: 44 * S, ry: 32 * S, cover: 0.64 },
  { id: 'frischermont', name: 'Frischermont', x: 1844 * S, y: 830 * S, rx: 42 * S, ry: 32 * S, cover: 0.64 },
  { id: 'msj', name: 'Mont-Saint-Jean', x: 1088 * S, y: 296 * S, rx: 56 * S, ry: 44 * S, cover: 0.66 },
  { id: 'braine', name: "Braine-l'Alleud", x: 274 * S, y: 612 * S, rx: 72 * S, ry: 50 * S, cover: 0.62 },
  { id: 'la-belle-alliance', name: 'La Belle Alliance', x: 1196 * S, y: 1038 * S, rx: 42 * S, ry: 32 * S, cover: 0.68 },
  { id: 'merbe-braine', name: 'Merbe-Braine', x: 658 * S, y: 440 * S, rx: 42 * S, ry: 32 * S, cover: 0.68 },
];

const QUATRE_BRAS_URBAN_ZONES: UrbanZone[] = [
  { id: 'qb-crossroads', name: 'Quatre Bras', x: 2044, y: 866, rx: 112, ry: 88, cover: 0.62 },
  { id: 'gemioncourt', name: 'Gémioncourt', x: 2104, y: 1396, rx: 98, ry: 74, cover: 0.56 },
  { id: 'frasnes', name: 'Frasnes', x: 2120, y: 2018, rx: 130, ry: 92, cover: 0.6 },
  { id: 'piraumont', name: 'Piraumont', x: 3078, y: 1254, rx: 68, ry: 52, cover: 0.66 },
  { id: 'pierrepont', name: 'Pierrepont', x: 1598, y: 1554, rx: 62, ry: 46, cover: 0.66 },
  { id: 'grand-pierrepont', name: 'Grand Pierrepont', x: 1628, y: 1692, rx: 64, ry: 48, cover: 0.66 },
  { id: 'thyle', name: 'Thyle', x: 2792, y: 908, rx: 62, ry: 46, cover: 0.68 },
];

const LIGNY_URBAN_ZONES: UrbanZone[] = [
  { id: 'ligny-village', name: 'Ligny', x: 1986, y: 1268, rx: 148, ry: 108, cover: 0.56 },
  { id: 'st-amand', name: 'St-Amand', x: 1205, y: 1318, rx: 116, ry: 88, cover: 0.58 },
  { id: 'st-amand-haye', name: 'St-Amand-la-Haye', x: 1138, y: 1456, rx: 92, ry: 68, cover: 0.62 },
  { id: 'la-haye-ligny', name: 'La Haye', x: 1295, y: 1465, rx: 78, ry: 58, cover: 0.62 },
  { id: 'wagnelee', name: 'Wagnelée', x: 848, y: 1262, rx: 72, ry: 54, cover: 0.66 },
  { id: 'sombreffe', name: 'Sombreffe', x: 2898, y: 628, rx: 112, ry: 84, cover: 0.6 },
  { id: 'brye', name: 'Brye', x: 1468, y: 740, rx: 96, ry: 72, cover: 0.62 },
  { id: 'fleurus', name: 'Fleurus', x: 1742, y: 2104, rx: 132, ry: 94, cover: 0.6 },
  { id: 'boignee', name: 'Boignée', x: 2665, y: 1212, rx: 68, ry: 52, cover: 0.66 },
  { id: 'balatre', name: 'Balâtre', x: 2956, y: 1280, rx: 72, ry: 54, cover: 0.66 },
  { id: 'tongrinne', name: 'Tongrinne', x: 2922, y: 1006, rx: 70, ry: 54, cover: 0.66 },
];

const BORODINO_URBAN_ZONES: UrbanZone[] = [
  { id: 'borodino-village', name: 'Borodino', x: 1710, y: 640, rx: 90, ry: 64, cover: 0.62 },
  { id: 'gorki', name: 'Gorki', x: 2660, y: 540, rx: 80, ry: 58, cover: 0.6 },
  { id: 'great-redoubt', name: 'Great Redoubt (Raevsky)', x: 2350, y: 1050, rx: 85, ry: 70, cover: 0.72 },
  { id: 'fleches', name: 'Bagration Flèches', x: 2060, y: 1480, rx: 110, ry: 85, cover: 0.68 },
  { id: 'semenovskoye', name: 'Semenovskoye', x: 2410, y: 1470, rx: 75, ry: 56, cover: 0.58 },
  { id: 'utitsa', name: 'Utitsa', x: 2380, y: 2200, rx: 70, ry: 50, cover: 0.62 },
  { id: 'shevardino', name: 'Shevardino', x: 950, y: 1520, rx: 65, ry: 50, cover: 0.65 },
];

export function getUrbanZones(preset: MapPresetId): UrbanZone[] {
  if (preset === 'quatre_bras') return QUATRE_BRAS_URBAN_ZONES;
  if (preset === 'ligny') return LIGNY_URBAN_ZONES;
  if (preset === 'waterloo') return WATERLOO_URBAN_ZONES;
  if (preset === 'borodino') return BORODINO_URBAN_ZONES;
  return [];
}

export function getUrbanZoneAt(
  x: number,
  y: number,
  preset: MapPresetId
): UrbanZone | null {
  const zones = getUrbanZones(preset);
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dx = (x - z.x) / z.rx;
    const dy = (y - z.y) / z.ry;
    if (dx * dx + dy * dy <= 1) return z;
  }
  return null;
}

interface FieldPatch {
  pts: Array<[number, number]>;
  color: string;
  angle: number;
  stripe: number;
}

interface WoodPatch {
  pts: Array<[number, number]>;
  density: number;
  seed: number;
  dark?: boolean;
}

const WATERLOO_FIELDS: FieldPatch[] = [
  { pts: [[820, 560], [1070, 550], [1075, 650], [835, 665]], color: 'rgba(156, 141, 79, 0.34)', angle: 0.08, stripe: 9 },
  { pts: [[840, 678], [1065, 670], [1085, 845], [860, 860]], color: 'rgba(130, 121, 69, 0.28)', angle: -0.04, stripe: 11 },
  { pts: [[1190, 540], [1480, 558], [1465, 680], [1180, 645]], color: 'rgba(164, 149, 84, 0.36)', angle: 0.12, stripe: 8 },
  { pts: [[1188, 695], [1515, 708], [1495, 855], [1205, 840]], color: 'rgba(143, 130, 74, 0.32)', angle: 0.05, stripe: 10 },
  { pts: [[1240, 865], [1590, 882], [1565, 1020], [1235, 1002]], color: 'rgba(162, 144, 80, 0.28)', angle: -0.08, stripe: 9 },
  { pts: [[830, 875], [1120, 868], [1140, 1018], [848, 1025]], color: 'rgba(150, 134, 76, 0.26)', angle: 0.16, stripe: 10 },
  { pts: [[460, 560], [720, 545], [705, 680], [450, 695]], color: 'rgba(144, 132, 76, 0.28)', angle: -0.1, stripe: 11 },
  { pts: [[380, 820], [600, 805], [585, 980], [360, 995]], color: 'rgba(132, 126, 72, 0.25)', angle: 0.2, stripe: 12 },
  { pts: [[820, 1065], [1155, 1060], [1170, 1235], [840, 1245]], color: 'rgba(145, 130, 74, 0.24)', angle: 0.03, stripe: 10 },
  { pts: [[1265, 1070], [1535, 1085], [1520, 1260], [1270, 1250]], color: 'rgba(154, 139, 78, 0.26)', angle: -0.05, stripe: 10 },
  { pts: [[1220, 290], [1600, 315], [1580, 470], [1200, 445]], color: 'rgba(158, 143, 82, 0.26)', angle: 0.14, stripe: 11 },
  { pts: [[640, 220], [980, 200], [995, 360], [660, 385]], color: 'rgba(146, 136, 78, 0.24)', angle: -0.09, stripe: 11 },
  { pts: [[1540, 820], [1760, 815], [1755, 1015], [1530, 1005]], color: 'rgba(138, 127, 72, 0.24)', angle: 0.1, stripe: 10 },
].map((f) => ({
  ...f,
  pts: f.pts.map(([x, y]) => [x * S, y * S] as [number, number]),
  stripe: Math.round(f.stripe * S),
}));

const WATERLOO_WOODS: WoodPatch[] = [
  { pts: [[1180, -20], [1860, -20], [1820, 165], [1680, 205], [1520, 185], [1360, 210], [1240, 155], [1165, 90]], density: 0.9, seed: 101, dark: true },
  { pts: [[180, -20], [880, -20], [820, 125], [640, 155], [420, 135], [220, 160]], density: 0.85, seed: 102, dark: true },
  { pts: [[632, 810], [775, 808], [798, 868], [778, 932], [698, 946], [625, 916], [610, 858]], density: 1.15, seed: 202 },
  { pts: [[1945, 795], [2165, 760], [2335, 810], [2370, 1025], [2275, 1185], [2040, 1165], [1915, 1065], [1895, 915]], density: 1.05, seed: 303, dark: true },
  { pts: [[1865, 825], [1945, 810], [1960, 890], [1875, 905]], density: 0.95, seed: 404 },
  { pts: [[1725, 718], [1815, 710], [1825, 768], [1735, 774]], density: 0.85, seed: 405 },
  { pts: [[1775, 1295], [2015, 1265], [2055, 1410], [1925, 1465], [1760, 1415]], density: 0.95, seed: 505 },
  { pts: [[40, 320], [240, 300], [275, 445], [150, 490], [30, 450]], density: 0.9, seed: 606 },
  { pts: [[35, 840], [195, 815], [230, 995], [140, 1065], [25, 1020]], density: 0.85, seed: 607 },
  { pts: [[1995, 195], [2290, 155], [2390, 310], [2265, 385], [2020, 350]], density: 0.9, seed: 707 },
  { pts: [[1745, 1045], [1825, 1035], [1840, 1095], [1755, 1105]], density: 0.85, seed: 808 },
].map((w) => ({
  ...w,
  pts: w.pts.map(([x, y]) => [x * S, y * S] as [number, number]),
}));

const QUATRE_BRAS_FIELDS: FieldPatch[] = [
  { pts: [[2120, 940], [2820, 955], [2780, 1320], [2160, 1330]], color: 'rgba(162, 147, 82, 0.34)', angle: 0.08, stripe: 15 },
  { pts: [[2210, 1430], [2920, 1420], [2950, 1790], [2240, 1810]], color: 'rgba(146, 134, 76, 0.3)', angle: -0.06, stripe: 16 },
  { pts: [[1710, 1020], [2030, 1010], [2040, 1380], [1725, 1365]], color: 'rgba(154, 139, 78, 0.28)', angle: 0.04, stripe: 15 },
  { pts: [[760, 1420], [1340, 1440], [1310, 1890], [720, 1860]], color: 'rgba(138, 128, 72, 0.28)', angle: -0.1, stripe: 17 },
  { pts: [[2860, 1410], [3440, 1420], [3420, 1780], [2840, 1760]], color: 'rgba(158, 144, 80, 0.28)', angle: 0.12, stripe: 16 },
  { pts: [[1540, 410], [2060, 420], [2050, 740], [1520, 730]], color: 'rgba(150, 138, 78, 0.26)', angle: -0.05, stripe: 16 },
  { pts: [[2180, 430], [2740, 450], [2720, 760], [2160, 740]], color: 'rgba(142, 132, 74, 0.24)', angle: 0.09, stripe: 16 },
  { pts: [[1680, 1760], [2090, 1750], [2070, 2120], [1660, 2100]], color: 'rgba(154, 140, 78, 0.26)', angle: 0.02, stripe: 15 },
];

const QUATRE_BRAS_WOODS: WoodPatch[] = [
  // Famous Bois de Bossu (huge western woodland dominating Quatre Bras)
  {
    pts: [
      [1120, 895], [1545, 860], [1665, 985], [1695, 1185], [1645, 1415],
      [1520, 1525], [1340, 1510], [1180, 1410], [1085, 1235], [1075, 1045],
    ],
    density: 1.1,
    seed: 901,
    dark: true,
  },
  // Bois de la Hutte / Delhutte (southeast flank)
  { pts: [[2920, 1760], [3360, 1720], [3440, 1980], [3260, 2180], [2890, 2120]], density: 0.95, seed: 902, dark: true },
  // Small northern Thyle copse
  { pts: [[2950, 710], [3180, 690], [3240, 860], [2980, 890]], density: 0.9, seed: 903 },
  // Western fringe wood beyond Nivelles road
  { pts: [[180, 990], [560, 960], [610, 1290], [420, 1420], [140, 1340]], density: 0.9, seed: 904, dark: true },
  // Piraumont hedge wood
  { pts: [[3120, 1240], [3360, 1210], [3400, 1380], [3140, 1410]], density: 0.9, seed: 905 },
  // Southern woods near Frasnes
  { pts: [[1480, 2140], [1920, 2110], [1960, 2380], [1460, 2390]], density: 0.85, seed: 906 },
];

const LIGNY_FIELDS: FieldPatch[] = [
  { pts: [[1560, 780], [2180, 760], [2140, 1080], [1540, 1110]], color: 'rgba(162, 146, 80, 0.34)', angle: -0.06, stripe: 15 },
  { pts: [[2240, 740], [2780, 720], [2760, 1010], [2220, 1020]], color: 'rgba(150, 138, 76, 0.3)', angle: 0.09, stripe: 16 },
  { pts: [[1380, 1490], [1960, 1470], [1940, 1860], [1360, 1890]], color: 'rgba(160, 144, 80, 0.32)', angle: 0.05, stripe: 15 },
  { pts: [[2080, 1380], [2680, 1360], [2640, 1790], [2060, 1810]], color: 'rgba(148, 135, 76, 0.3)', angle: -0.08, stripe: 16 },
  { pts: [[620, 860], [1160, 840], [1140, 1160], [600, 1180]], color: 'rgba(146, 134, 76, 0.28)', angle: 0.12, stripe: 16 },
  { pts: [[2840, 1380], [3440, 1360], [3410, 1780], [2820, 1800]], color: 'rgba(152, 138, 78, 0.26)', angle: 0.06, stripe: 16 },
  { pts: [[1680, 320], [2380, 310], [2360, 620], [1660, 630]], color: 'rgba(154, 142, 82, 0.24)', angle: -0.04, stripe: 16 },
];

const LIGNY_WOODS: WoodPatch[] = [
  { pts: [[160, 1580], [640, 1520], [720, 1860], [520, 2060], [140, 1980]], density: 0.95, seed: 1201, dark: true },
  { pts: [[840, 1620], [1080, 1600], [1120, 1790], [860, 1820]], density: 0.9, seed: 1202 },
  { pts: [[3180, 1420], [3580, 1380], [3680, 1680], [3420, 1820], [3160, 1720]], density: 0.95, seed: 1203, dark: true },
  { pts: [[250, 220], [780, 190], [820, 480], [540, 560], [210, 490]], density: 0.9, seed: 1204, dark: true },
  { pts: [[3220, 180], [3740, 160], [3820, 460], [3480, 560], [3200, 440]], density: 0.9, seed: 1205, dark: true },
];

const BORODINO_FIELDS: FieldPatch[] = [
  // Rye and wheat fields between Kolocha and Raevsky redoubt
  { pts: [[1620, 780], [2280, 760], [2240, 1020], [1600, 1040]], color: 'rgba(168, 152, 82, 0.32)', angle: 0.04, stripe: 16 },
  { pts: [[2340, 740], [2920, 720], [2890, 980], [2320, 1000]], color: 'rgba(154, 142, 78, 0.28)', angle: -0.06, stripe: 16 },
  // Between Raevsky redoubt and Semenovskoye
  { pts: [[2220, 1140], [2780, 1120], [2750, 1420], [2190, 1440]], color: 'rgba(162, 146, 80, 0.3)', angle: 0.08, stripe: 15 },
  // West of Semenovsky ravine toward Flèches
  { pts: [[1440, 1260], [1980, 1240], [1960, 1580], [1420, 1600]], color: 'rgba(150, 138, 76, 0.28)', angle: -0.05, stripe: 16 },
  // South towards Utitsa
  { pts: [[2180, 1660], [2780, 1640], [2760, 2020], [2160, 2040]], color: 'rgba(156, 142, 78, 0.26)', angle: 0.02, stripe: 16 },
  // Gorki northern agricultural flats
  { pts: [[2440, 280], [3180, 260], [3150, 520], [2420, 540]], color: 'rgba(152, 140, 80, 0.24)', angle: -0.08, stripe: 17 },
  // Shevardino open plateau
  { pts: [[680, 1380], [1180, 1360], [1160, 1720], [660, 1740]], color: 'rgba(146, 134, 76, 0.26)', angle: 0.06, stripe: 16 },
];

const BORODINO_WOODS: WoodPatch[] = [
  // Utitsa Forest (dense Russian birch and pine forest)
  {
    pts: [
      [1420, 1680], [1880, 1640], [2120, 1780], [2160, 2040], [1980, 2190],
      [1620, 2180], [1380, 2040], [1340, 1840],
    ],
    density: 1.15,
    seed: 18121,
    dark: true,
  },
  // Northern Kolocha pine woods beyond Borodino
  {
    pts: [
      [1180, 160], [1740, 140], [1820, 420], [1540, 460], [1220, 390],
    ],
    density: 0.95,
    seed: 18122,
    dark: true,
  },
  // Gorki eastern woods
  {
    pts: [
      [3120, 380], [3680, 340], [3740, 680], [3320, 760], [3080, 620],
    ],
    density: 0.9,
    seed: 18123,
    dark: true,
  },
  // Shevardino / Doronino copse
  {
    pts: [
      [580, 1740], [940, 1720], [980, 1980], [620, 2020],
    ],
    density: 0.9,
    seed: 18124,
  },
  // Semenovsky brook willow fringe
  {
    pts: [
      [2040, 1180], [2140, 1160], [2180, 1380], [2060, 1390],
    ],
    density: 0.85,
    seed: 18125,
  },
  // Woods south of Utitsa along Old Smolensk Road
  {
    pts: [
      [2180, 2260], [2780, 2240], [2840, 2460], [2220, 2480],
    ],
    density: 0.95,
    seed: 18126,
    dark: true,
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

function drawFields(ctx: CanvasRenderingContext2D, fields: FieldPatch[]): void {
  for (const f of fields) {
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
    ctx.strokeStyle = 'rgba(72, 64, 34, 0.12)';
    ctx.lineWidth = 2;
    const span = Math.max(maxX - minX, maxY - minY) + 120;
    for (let sy = -span / 2; sy <= span / 2; sy += f.stripe) {
      ctx.beginPath();
      ctx.moveTo(-span / 2, sy);
      ctx.lineTo(span / 2, sy);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawWoodland(ctx: CanvasRenderingContext2D, wood: WoodPatch): void {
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

  ctx.save();
  ctx.translate(12, 14);
  traceSmoothPolygon(ctx, wood.pts);
  ctx.fillStyle = 'rgba(18, 22, 13, 0.36)';
  ctx.fill();
  ctx.restore();

  traceSmoothPolygon(ctx, wood.pts);
  ctx.fillStyle = wood.dark ? '#2b3a24' : '#35462b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20, 28, 15, 0.45)';
  ctx.stroke();

  const area = (maxX - minX) * (maxY - minY);
  const count = Math.min(720, Math.floor((area / 1200) * wood.density));
  const trees: Array<{ x: number; y: number; r: number; tone: number }> = [];
  for (let i = 0; i < count; i++) {
    const tx = minX + rand() * (maxX - minX);
    const ty = minY + rand() * (maxY - minY);
    if (!pointInPolygon(tx, ty, wood.pts)) continue;
    trees.push({ x: tx, y: ty, r: 10 + rand() * 15, tone: rand() });
  }

  for (const t of trees) {
    ctx.beginPath();
    ctx.arc(t.x + 3.5, t.y + 4, t.r, 0, Math.PI * 2);
    ctx.fillStyle = wood.dark ? 'rgba(19, 27, 15, 0.52)' : 'rgba(24, 34, 19, 0.48)';
    ctx.fill();
  }

  const palette = wood.dark
    ? ['#314328', '#394d2e', '#2c3c24', '#405434']
    : ['#3c5031', '#475c38', '#35472a', '#4f653e'];
  for (const t of trees) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = palette[Math.floor(t.tone * palette.length)];
    ctx.fill();
  }

  for (const t of trees) {
    if (t.tone < 0.35) continue;
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.28, t.y - t.r * 0.28, t.r * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = wood.dark ? 'rgba(98, 120, 74, 0.28)' : 'rgba(118, 139, 86, 0.34)';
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
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x, y, w, h);
  const cols = Math.max(3, Math.floor(w / 22));
  const rows = Math.max(2, Math.floor(h / 22));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = x + ((c + 0.5) * w) / cols;
      const ty = y + ((r + 0.5) * h) / rows;
      ctx.beginPath();
      ctx.arc(tx + 1.5, ty + 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 28, 14, 0.45)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx, ty, 5.6, 0, Math.PI * 2);
      ctx.fillStyle = '#4b6137';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx - 1.5, ty - 1.5, 2.5, 0, Math.PI * 2);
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
  // Cast ground shadow
  ctx.fillStyle = 'rgba(15, 16, 12, 0.56)';
  ctx.fillRect(-w / 2 + 3.2, -h / 2 + 3.8, w, h);
  // Roof base
  ctx.fillStyle = roofColor;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  // Sunlit pitched-roof facet (NW light)
  ctx.fillStyle = 'rgba(242, 204, 174, 0.28)';
  ctx.fillRect(-w / 2, -h / 2, w, h * 0.45);
  // Shaded lower roof slope
  ctx.fillStyle = 'rgba(28, 14, 10, 0.24)';
  ctx.fillRect(-w / 2, h * 0.04, w, h * 0.46);
  // Crisp roof ridge line
  ctx.strokeStyle = 'rgba(255, 232, 208, 0.34)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 1.5, 0);
  ctx.lineTo(w / 2 - 1.5, 0);
  ctx.stroke();
  // Dark masonry outline
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawChurch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  angle = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  // Graveyard / stone terrace
  ctx.fillStyle = 'rgba(148, 138, 114, 0.58)';
  ctx.fillRect(-20, -16, 40, 32);
  ctx.strokeStyle = 'rgba(48, 40, 30, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-20, -16, 40, 32);
  // Cruciform slate nave + transept
  drawBuildingRect(ctx, 0, 0, 26, 12, 0, '#515c69');
  drawBuildingRect(ctx, 2, 0, 11, 22, 0, '#495360');
  // Bell tower spire
  ctx.fillStyle = 'rgba(12, 14, 12, 0.6)';
  ctx.fillRect(-10, -4, 12, 12);
  ctx.fillStyle = '#d4cab6';
  ctx.fillRect(-12, -6, 11, 11);
  ctx.strokeStyle = '#25211a';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-12, -6, 11, 11);
  ctx.fillStyle = '#38414d';
  ctx.beginPath();
  ctx.moveTo(-6.5, -0.5);
  ctx.lineTo(-11, -5);
  ctx.lineTo(-2, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVillageGround(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.12, 0, 0, Math.max(rx, ry));
  g.addColorStop(0, 'rgba(148, 134, 102, 0.52)');
  g.addColorStop(0.62, 'rgba(116, 104, 76, 0.28)');
  g.addColorStop(1, 'rgba(92, 82, 58, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStoneWall(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(42, 34, 24, 0.78)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = '#cbc1aa';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawStream(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, width = 9): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, pts);
  ctx.strokeStyle = 'rgba(46, 62, 42, 0.45)';
  ctx.lineWidth = width * 2.3;
  ctx.stroke();
  ctx.strokeStyle = '#4e6f7c';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148, 184, 198, 0.45)';
  ctx.lineWidth = width * 0.3;
  ctx.stroke();
  ctx.restore();
}

function drawRoad(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  width = 11,
  highway = false,
  dashedHedge = false
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, pts);
  ctx.strokeStyle = highway ? 'rgba(46, 37, 25, 0.78)' : 'rgba(54, 44, 30, 0.55)';
  ctx.lineWidth = width * 1.7;
  ctx.stroke();
  ctx.strokeStyle = highway ? '#c9b78f' : '#a89670';
  ctx.lineWidth = width;
  ctx.stroke();
  if (highway) {
    ctx.strokeStyle = 'rgba(228, 216, 188, 0.45)';
    ctx.lineWidth = width * 0.24;
    ctx.stroke();
  }
  if (dashedHedge) {
    ctx.setLineDash([6, 14]);
    ctx.strokeStyle = 'rgba(38, 52, 26, 0.55)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaterlooBuildings(ctx: CanvasRenderingContext2D, bCtx?: CanvasRenderingContext2D): void {
  const drawB = (x: number, y: number, w: number, h: number, a = 0, col = '#9b4a34') => {
    drawBuildingRect(ctx, x, y, w, h, a, col);
    if (bCtx) drawBuildingRect(bCtx, x, y, w, h, a, col);
  };
  const drawW = (x1: number, y1: number, x2: number, y2: number) => {
    drawStoneWall(ctx, x1, y1, x2, y2);
    if (bCtx) drawStoneWall(bCtx, x1, y1, x2, y2);
  };
  const drawC = (x: number, y: number, sc = 1, a = 0) => {
    drawChurch(ctx, x, y, sc, a);
    if (bCtx) drawChurch(bCtx, x, y, sc, a);
  };

  // Expanded Château d'Hougoumont fortress complex
  // Grand formal walled garden, gardener's cottage, north gatehouse, chateau, chapel, cow barn, hollow orchard
  drawVillageGround(ctx, 708 * S, 768 * S, 88 * S, 68 * S, 0.04);
  drawOrchard(ctx, 768 * S, 736 * S, 78 * S, 62 * S);
  drawOrchard(ctx, 642 * S, 738 * S, 32 * S, 58 * S);

  // High brick garden wall & formal parterre
  ctx.save();
  ctx.fillStyle = '#738252';
  ctx.fillRect(720 * S, 742 * S, 54 * S, 54 * S);
  ctx.strokeStyle = '#c8beaa';
  ctx.lineWidth = 3.6;
  ctx.strokeRect(720 * S, 742 * S, 54 * S, 54 * S);
  // Interior courtyard flagstones
  ctx.fillStyle = '#b9ae95';
  ctx.fillRect(668 * S, 742 * S, 52 * S, 54 * S);
  ctx.strokeStyle = '#403429';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(668 * S, 742 * S, 52 * S, 54 * S);
  ctx.restore();

  // If building layer is active, replicate courtyards & walls onto bCtx
  if (bCtx) {
    bCtx.save();
    bCtx.strokeStyle = '#c8beaa';
    bCtx.lineWidth = 3.6;
    bCtx.strokeRect(720 * S, 742 * S, 54 * S, 54 * S);
    bCtx.strokeStyle = '#403429';
    bCtx.lineWidth = 3.2;
    bCtx.strokeRect(668 * S, 742 * S, 52 * S, 54 * S);
    bCtx.restore();
  }

  // Château Main House (grand manor with slate roof)
  drawB(694 * S, 750 * S, 48 * S, 11 * S, 0, '#4a5768');
  // North Gatehouse (scene of the famous shut gate)
  drawB(694 * S, 738 * S, 18 * S, 8 * S, 0, '#9e4730');
  // Chapel & Gardener's Cottage
  drawB(694 * S, 768 * S, 14 * S, 10 * S, 0, '#c4b9a2');
  // West Great Barn
  drawB(672 * S, 770 * S, 11 * S, 44 * S, 0, '#8e3f2a');
  // East Cow Shed & Stables
  drawB(718 * S, 768 * S, 12 * S, 40 * S, 0, '#a64d36');
  // South Farm Gate & Outbuilding facing the wood
  drawB(694 * S, 794 * S, 30 * S, 10 * S, 0, '#8d3f2a');
  // Gardener's Cottage in Walled Garden
  drawB(762 * S, 748 * S, 12 * S, 10 * S, 0, '#9b4630');

  // Brick garden interior dividing walls & walkways
  drawW(720 * S, 768 * S, 774 * S, 768 * S);
  drawW(746 * S, 742 * S, 746 * S, 796 * S);
  drawW(670 * S, 796 * S, 720 * S, 796 * S);

  // La Haye Sainte fortified farmstead & sandpit
  drawVillageGround(ctx, 1112 * S, 688 * S, 48 * S, 42 * S);
  drawOrchard(ctx, 1092 * S, 708 * S, 40 * S, 28 * S);

  ctx.save();
  ctx.fillStyle = '#c0b49c';
  ctx.fillRect(1094 * S, 668 * S, 36 * S, 36 * S);
  ctx.strokeStyle = '#3b3026';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(1094 * S, 668 * S, 36 * S, 36 * S);
  ctx.restore();

  if (bCtx) {
    bCtx.save();
    bCtx.strokeStyle = '#3b3026';
    bCtx.lineWidth = 3.2;
    bCtx.strokeRect(1094 * S, 668 * S, 36 * S, 36 * S);
    bCtx.restore();
  }

  // Main dwelling house with brick facade
  drawB(1112 * S, 672 * S, 32 * S, 8 * S, 0, '#a14831');
  // West Great Barn (loopholed for riflemen)
  drawB(1097 * S, 686 * S, 8 * S, 28 * S, 0, '#8e3f2b');
  // East Stables & Pigsties facing the Charleroi highway
  drawB(1127 * S, 686 * S, 8 * S, 26 * S, 0, '#9d4630');
  // South Gate & courtyard wall
  drawB(1112 * S, 701 * S, 24 * S, 7 * S, 0, '#93412d');

  // Sandpit and earthen knoll opposite La Haye Sainte (95th Rifles post)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(1174 * S, 668 * S, 20 * S, 13 * S, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#b89f6d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(68, 52, 28, 0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // La Belle Alliance inn & outbuildings
  drawVillageGround(ctx, 1196 * S, 1038 * S, 34 * S, 24 * S);
  drawB(1200 * S, 1030 * S, 18 * S, 10 * S, 0.04, '#a64e36');
  drawB(1203 * S, 1044 * S, 14 * S, 9 * S, 0.04, '#8c3f2b');
  drawB(1179 * S, 1037 * S, 11 * S, 8 * S, 0.04, '#9a4630');
  drawB(1218 * S, 1038 * S, 10 * S, 7 * S, 0.04, '#a24a32');

  // Papelotte, La Haye, Smohain & Frischermont eastern farm belt
  drawVillageGround(ctx, 1598 * S, 704 * S, 36 * S, 26 * S);
  drawOrchard(ctx, 1582 * S, 712 * S, 32 * S, 18 * S);
  drawBuildingRect(ctx, 1596 * S, 700 * S, 22 * S, 11 * S, -0.05);
  drawBuildingRect(ctx, 1582 * S, 704 * S, 10 * S, 14 * S, 0.02, '#8d3f2a');
  drawBuildingRect(ctx, 1612 * S, 706 * S, 12 * S, 8 * S, -0.08, '#a64d36');

  drawVillageGround(ctx, 1698 * S, 718 * S, 34 * S, 24 * S);
  drawBuildingRect(ctx, 1690 * S, 714 * S, 18 * S, 10 * S, 0.06);
  drawBuildingRect(ctx, 1702 * S, 724 * S, 14 * S, 8 * S, 0.06);
  drawBuildingRect(ctx, 1712 * S, 712 * S, 12 * S, 8 * S, -0.04, '#8e3f2b');

  drawVillageGround(ctx, 1808 * S, 682 * S, 38 * S, 26 * S);
  drawBuildingRect(ctx, 1796 * S, 678 * S, 14 * S, 9 * S, -0.1);
  drawBuildingRect(ctx, 1815 * S, 674 * S, 12 * S, 8 * S, 0.08);
  drawBuildingRect(ctx, 1810 * S, 689 * S, 13 * S, 8 * S, 0);
  drawBuildingRect(ctx, 1790 * S, 690 * S, 11 * S, 7 * S, 0.14, '#8d3f2a');
  drawBuildingRect(ctx, 1828 * S, 684 * S, 12 * S, 8 * S, -0.08, '#a34c34');

  drawVillageGround(ctx, 1844 * S, 830 * S, 36 * S, 26 * S);
  drawOrchard(ctx, 1816 * S, 832 * S, 26 * S, 18 * S);
  drawBuildingRect(ctx, 1836 * S, 822 * S, 20 * S, 12 * S, -0.12);
  drawBuildingRect(ctx, 1852 * S, 834 * S, 12 * S, 8 * S, 0.08);
  drawBuildingRect(ctx, 1858 * S, 820 * S, 12 * S, 8 * S, -0.04, '#8f402c');

  // Plancenoit dense town cluster with church, lanes & orchards (major urban battleground)
  drawVillageGround(ctx, 1658 * S, 1152 * S, 84 * S, 58 * S, -0.06);
  drawOrchard(ctx, 1608 * S, 1118 * S, 28 * S, 22 * S);
  drawOrchard(ctx, 1692 * S, 1166 * S, 30 * S, 20 * S);
  const plancenoit: Array<[number, number, number, number, number, string?]> = [
    [1640, 1130, 16, 9, 0.2], [1662, 1126, 14, 9, -0.1, '#a64f38'], [1682, 1138, 15, 9, 0.3],
    [1632, 1148, 14, 9, -0.15, '#8d3f2a'], [1675, 1158, 16, 10, 0.1], [1650, 1166, 14, 9, -0.05],
    [1622, 1164, 12, 8, 0.25], [1695, 1152, 12, 8, -0.2, '#a34c34'],
    [1618, 1144, 14, 8, 0.12, '#92412c'], [1638, 1178, 15, 9, -0.08],
    [1668, 1176, 16, 9, 0.06, '#a54e37'], [1696, 1130, 14, 8, 0.18, '#8d3f2a'],
    [1708, 1144, 12, 8, -0.12], [1648, 1118, 14, 8, 0.05, '#9d4630'],
    [1674, 1120, 13, 8, -0.1], [1614, 1156, 11, 7, 0.04, '#8d3f2a'],
    [1686, 1166, 13, 8, 0.16], [1626, 1176, 13, 8, -0.14],
  ];
  for (const [bx, by, bw, bh, ba, col] of plancenoit) {
    drawBuildingRect(ctx, bx * S, by * S, bw * S, bh * S, ba, col);
  }
  drawChurch(ctx, 1658 * S, 1148 * S, 1.12, 0.05);

  // Mont-Saint-Jean village cluster
  drawVillageGround(ctx, 1088 * S, 296 * S, 56 * S, 42 * S);
  const msj: Array<[number, number, number, number, number, string?]> = [
    [1066, 278, 18, 10, 0.05], [1100, 275, 16, 10, -0.04, '#a64d36'],
    [1072, 298, 22, 11, 0.02], [1106, 296, 15, 10, 0.08, '#8d3f2a'], [1086, 316, 16, 9, -0.05],
    [1054, 292, 14, 9, 0.12], [1114, 314, 14, 8, -0.06], [1072, 318, 12, 8, 0.04],
    [1102, 258, 14, 8, 0.06, '#93412d'], [1074, 260, 14, 9, -0.04],
  ];
  for (const [bx, by, bw, bh, ba, col] of msj) {
    drawBuildingRect(ctx, bx * S, by * S, bw * S, bh * S, ba, col);
  }

  // Merbe-Braine
  drawVillageGround(ctx, 658 * S, 440 * S, 36 * S, 26 * S);
  drawBuildingRect(ctx, 648 * S, 434 * S, 15 * S, 9 * S, 0.1);
  drawBuildingRect(ctx, 668 * S, 438 * S, 14 * S, 8 * S, -0.08);
  drawBuildingRect(ctx, 656 * S, 449 * S, 13 * S, 8 * S, 0.04);
  drawBuildingRect(ctx, 636 * S, 445 * S, 12 * S, 8 * S, -0.06, '#8d3f2a');
  drawBuildingRect(ctx, 678 * S, 450 * S, 12 * S, 8 * S, 0.08, '#a64d36');

  // Braine-l'Alleud town cluster with church
  drawVillageGround(ctx, 274 * S, 612 * S, 70 * S, 48 * S, -0.04);
  const braine: Array<[number, number, number, number, number, string?]> = [
    [255, 594, 18, 10, 0.1], [278, 590, 16, 10, -0.05], [300, 600, 15, 9, 0.2, '#a64d36'],
    [262, 614, 16, 10, -0.1, '#8d3f2a'], [286, 616, 18, 10, 0.05], [274, 632, 15, 9, 0.12],
    [244, 610, 13, 8, -0.15], [312, 618, 15, 9, 0.08], [298, 634, 14, 8, -0.06, '#8d3f2a'],
    [246, 628, 14, 8, 0.14, '#a24a32'], [266, 578, 15, 9, -0.04],
  ];
  for (const [bx, by, bw, bh, ba, col] of braine) {
    drawBuildingRect(ctx, bx * S, by * S, bw * S, bh * S, ba, col);
  }
  drawChurch(ctx, 278 * S, 608 * S, 1.05, 0.02);

  // Mon Plaisir, Rossomme & Le Caillou
  drawBuildingRect(ctx, 642 * S, 1034 * S, 18 * S, 10 * S, -0.06);
  drawBuildingRect(ctx, 654 * S, 1046 * S, 12 * S, 8 * S, 0.1);
  drawBuildingRect(ctx, 1218 * S, 1278 * S, 19 * S, 11 * S, 0.03);
  drawBuildingRect(ctx, 1236 * S, 1288 * S, 12 * S, 8 * S, -0.05);
  drawBuildingRect(ctx, 1242 * S, 1428 * S, 18 * S, 10 * S, 0.04);
  drawBuildingRect(ctx, 1254 * S, 1440 * S, 12 * S, 8 * S, 0.04);
}

function drawWaterlooRoadsAndStreams(ctx: CanvasRenderingContext2D): void {
  drawStream(
    ctx,
    [[1545, 725], [1660, 718], [1765, 704], [1885, 745], [2020, 726], [2185, 690], [2410, 642]].map(
      ([x, y]) => [x * S, y * S]
    ),
    9
  );
  drawStream(
    ctx,
    [[1685, 1170], [1795, 1205], [1935, 1250], [2120, 1288], [2410, 1255]].map(
      ([x, y]) => [x * S, y * S]
    ),
    9
  );

  const tracks: Array<Array<[number, number]>> = [
    [[540, 690], [674, 754]],
    [[674, 796], [648, 1030]],
    [[800, 770], [950, 675], [1096, 682]],
    [[1204, 1046], [1395, 1095], [1635, 1142]],
    [[1668, 1148], [1875, 1120], [2040, 1015], [2200, 810], [2280, 680], [2410, 610]],
    [[1652, 1168], [1565, 1345], [1510, 1510]],
    [[1480, 535], [1588, 692], [1690, 710], [1830, 818], [1885, 960], [1685, 1132]],
    [[275, 610], [510, 560], [655, 442], [900, 420], [1065, 315]],
  ];
  for (const t of tracks) {
    drawRoad(ctx, t.map(([x, y]) => [x * S, y * S]), 5.5, false);
  }

  drawRoad(
    ctx,
    [[-10, 520], [240, 512], [580, 506], [890, 508], [1124, 516], [1385, 530], [1615, 548], [1855, 562], [2120, 516], [2410, 476]].map(
      ([x, y]) => [x * S, y * S]
    ),
    8.5,
    false,
    true
  );
  drawRoad(
    ctx,
    [[1078, 326], [890, 470], [670, 610], [490, 745], [355, 985], [240, 1260], [148, 1510]].map(
      ([x, y]) => [x * S, y * S]
    ),
    10.5,
    true
  );
  drawRoad(
    ctx,
    [[1078, -10], [1086, 290], [1124, 516], [1142, 685], [1168, 865], [1190, 1035], [1210, 1278], [1232, 1510]].map(
      ([x, y]) => [x * S, y * S]
    ),
    13.5,
    true
  );
}

function drawQuatreBrasTerrain(ctx: CanvasRenderingContext2D): void {
  drawFields(ctx, QUATRE_BRAS_FIELDS);

  // Damp stream corridor & Materne pond
  drawStream(ctx, [[1540, 1495], [1880, 1440], [2160, 1390], [2420, 1315], [2780, 1185], [3120, 1090], [3620, 990]], 8);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(2390, 1310, 46, 26, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#4e6f7c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 48, 36, 0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Iconic crossroads paved highways (Brussels–Charleroi & Nivelles–Namur!)
  drawRoad(ctx, [[2030, -20], [2040, 860], [2080, 1360], [2120, 1980], [2160, 2520]], 14, true);
  drawRoad(ctx, [[-20, 855], [760, 880], [1480, 865], [2040, 860], [2820, 945], [3580, 1045], [4020, 1110]], 13.5, true);
  // Secondary tracks
  drawRoad(ctx, [[1600, 1560], [1840, 1465], [2080, 1380]], 6, false);
  drawRoad(ctx, [[2080, 1380], [2540, 1315], [3060, 1245], [3580, 1045]], 6, false);
  drawRoad(ctx, [[1460, 1520], [1640, 1740], [2110, 1995]], 5.5, false);

  for (const wood of QUATRE_BRAS_WOODS) drawWoodland(ctx, wood);

  // Quatre Bras crossroads village cluster (with inn, yards, barns & orchard)
  drawVillageGround(ctx, 2044, 866, 118, 88);
  drawOrchard(ctx, 1945, 810, 44, 38);
  drawOrchard(ctx, 2106, 874, 46, 36);
  drawBuildingRect(ctx, 2002, 835, 30, 17, 0.04);
  drawBuildingRect(ctx, 2078, 842, 34, 18, -0.05, '#a64e36');
  drawBuildingRect(ctx, 2015, 886, 28, 16, 0.02, '#8d3f2a');
  drawBuildingRect(ctx, 2076, 892, 26, 16, 0.06);
  drawBuildingRect(ctx, 1978, 868, 22, 14, -0.08, '#9b4630');
  drawBuildingRect(ctx, 2068, 812, 24, 14, 0.04, '#8d3f2a');
  drawBuildingRect(ctx, 2018, 804, 22, 13, -0.05);
  drawBuildingRect(ctx, 2108, 832, 24, 13, 0.1, '#a24a32');
  drawBuildingRect(ctx, 1994, 916, 26, 14, -0.04);
  drawBuildingRect(ctx, 2076, 922, 24, 14, 0.08, '#8d3f2a');

  // Gémioncourt fortified walled farm & orchard
  drawVillageGround(ctx, 2104, 1396, 104, 72);
  drawOrchard(ctx, 2116, 1340, 82, 52);
  drawOrchard(ctx, 2010, 1368, 46, 48);
  ctx.save();
  ctx.fillStyle = '#c0b49c';
  ctx.fillRect(2062, 1370, 56, 48);
  ctx.strokeStyle = '#3b3026';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(2062, 1370, 56, 48);
  ctx.restore();
  drawBuildingRect(ctx, 2090, 1376, 44, 11, 0, '#9e4730');
  drawBuildingRect(ctx, 2068, 1396, 12, 36, 0, '#8d3f2a');
  drawBuildingRect(ctx, 2112, 1396, 12, 36, 0, '#a64d36');
  drawBuildingRect(ctx, 2090, 1412, 26, 10, 0, '#93412d');
  drawStoneWall(ctx, 2056, 1366, 2124, 1366);
  drawStoneWall(ctx, 2120, 1366, 2120, 1422);

  // Frasnes village with church, yards & cottages
  drawVillageGround(ctx, 2120, 2018, 142, 96);
  drawOrchard(ctx, 2014, 1986, 44, 38);
  drawOrchard(ctx, 2192, 1986, 46, 40);
  const frasnes: Array<[number, number, number, number, number, string?]> = [
    [2068, 1985, 28, 16, 0.08], [2122, 1978, 30, 16, -0.05, '#a64e36'], [2166, 1998, 26, 15, 0.12],
    [2078, 2018, 26, 16, -0.08, '#8d3f2a'], [2138, 2022, 32, 17, 0.04], [2104, 2052, 28, 15, 0.02],
    [2054, 2036, 24, 14, 0.1], [2178, 2038, 26, 15, -0.06, '#a34c34'],
    [2146, 2056, 28, 15, -0.04, '#8d3f2a'], [2088, 1956, 26, 14, 0.05],
    [2162, 1964, 24, 14, -0.1], [2112, 2082, 26, 14, 0.04, '#92412c'],
  ];
  for (const [x, y, w, h, a, col] of frasnes) drawBuildingRect(ctx, x, y, w, h, a, col);
  drawChurch(ctx, 2116, 2014, 1.05, 0.04);

  // Pierrepont, Grand Pierrepont, Piraumont, La Bergerie, Thyle
  drawVillageGround(ctx, 1598, 1554, 58, 42);
  drawBuildingRect(ctx, 1590, 1545, 30, 16, -0.1);
  drawBuildingRect(ctx, 1622, 1558, 24, 14, 0.08, '#8d3f2a');
  drawBuildingRect(ctx, 1574, 1568, 22, 13, 0.04);
  drawVillageGround(ctx, 1628, 1692, 58, 44);
  drawBuildingRect(ctx, 1625, 1690, 32, 18, 0.05);
  drawBuildingRect(ctx, 1656, 1704, 22, 13, -0.08, '#a64d36');
  drawVillageGround(ctx, 3078, 1254, 62, 46);
  drawOrchard(ctx, 3012, 1228, 36, 30);
  drawBuildingRect(ctx, 3060, 1245, 30, 16, -0.08);
  drawBuildingRect(ctx, 3092, 1264, 22, 14, 0.06);
  drawBuildingRect(ctx, 3054, 1272, 24, 13, 0.1, '#8d3f2a');
  drawBuildingRect(ctx, 2138, 1665, 28, 16, 0.03);
  drawBuildingRect(ctx, 2168, 1678, 20, 12, -0.06, '#a24a32');
  drawBuildingRect(ctx, 2790, 910, 26, 14, -0.06);
  drawBuildingRect(ctx, 2820, 918, 22, 12, 0.08, '#8d3f2a');
}

function drawLignyTerrain(ctx: CanvasRenderingContext2D): void {
  drawFields(ctx, LIGNY_FIELDS);

  // Ligne Brook winding WSW -> ENE through St-Amand, Ligny, Boignée, and Balâtre
  drawStream(
    ctx,
    [
      [620, 1560], [980, 1465], [1220, 1345], [1540, 1315], [1860, 1295],
      [2040, 1265], [2380, 1225], [2680, 1215], [2960, 1260], [3460, 1215], [4020, 1140],
    ],
    10
  );

  // Historic highways: Nivelles–Namur across northern ridge & Charleroi–Fleurus–Sombreffe
  drawRoad(ctx, [[-20, 690], [920, 745], [1620, 785], [2360, 710], [2920, 635], [3580, 945], [4020, 1085]], 13.5, true);
  drawRoad(ctx, [[1680, 2520], [1740, 2120], [1860, 1720], [1980, 1260], [2180, 980], [2920, 635], [2990, -20]], 13.5, true);
  // Village connecting lanes
  drawRoad(ctx, [[860, 1260], [1180, 1310], [1580, 1290], [1980, 1260]], 6.5, false);
  drawRoad(ctx, [[1740, 2120], [1260, 1690], [1180, 1310], [1465, 765]], 6.5, false);
  drawRoad(ctx, [[1980, 1260], [2665, 1195], [2955, 1260]], 6, false);

  // Western road entering Wagnelée (d'Erlon approach)
  drawRoad(ctx, [[-20, 1210], [420, 1240], [860, 1260]], 11, true);

  for (const wood of LIGNY_WOODS) drawWoodland(ctx, wood);

  // St-Amand & St-Amand-la-Haye dense fortified village cluster
  drawVillageGround(ctx, 1205, 1318, 120, 86, -0.05);
  drawVillageGround(ctx, 1138, 1456, 86, 62, 0.04);
  drawOrchard(ctx, 1255, 1365, 62, 46);
  drawOrchard(ctx, 1102, 1310, 46, 38);
  const stamand: Array<[number, number, number, number, number, string?]> = [
    [1160, 1295, 28, 16, 0.1], [1202, 1288, 30, 16, -0.05, '#a64e36'], [1242, 1315, 26, 15, 0.08],
    [1175, 1335, 28, 16, -0.08, '#8d3f2a'], [1220, 1348, 26, 15, 0.04],
    [1110, 1440, 30, 16, 0.12], [1146, 1468, 28, 16, -0.06, '#a34c34'],
    [1285, 1455, 32, 18, 0.02], [1258, 1278, 26, 15, -0.1],
    [1146, 1268, 26, 14, 0.06, '#8d3f2a'], [1192, 1372, 26, 15, -0.04],
    [1236, 1392, 24, 14, 0.08, '#93412d'], [1096, 1474, 24, 14, -0.08],
    [1182, 1452, 26, 15, 0.05, '#8d3f2a'], [1316, 1468, 24, 14, -0.06],
  ];
  for (const [x, y, w, h, a, col] of stamand) drawBuildingRect(ctx, x, y, w, h, a, col);
  drawChurch(ctx, 1196, 1318, 1.08, -0.02);

  // Ligny major dense stone village astride the brook (historic street-to-street bloodbath!)
  drawVillageGround(ctx, 1986, 1268, 154, 108, -0.04);
  drawOrchard(ctx, 1858, 1236, 52, 42);
  drawOrchard(ctx, 2068, 1288, 56, 42);
  drawStoneWall(ctx, 1916, 1218, 2056, 1218);
  drawStoneWall(ctx, 1916, 1328, 2052, 1332);
  const ligny: Array<[number, number, number, number, number, string?]> = [
    [1940, 1235, 28, 16, 0.06], [1985, 1225, 30, 17, -0.08, '#a64e36'], [2025, 1245, 28, 15, 0.14],
    [1928, 1268, 28, 16, -0.04, '#8d3f2a'], [1972, 1278, 32, 17, 0.05], [2038, 1282, 26, 15, -0.12],
    [1955, 1308, 28, 16, 0.02, '#a34c34'], [2006, 1312, 30, 16, -0.05],
    [1898, 1296, 26, 15, 0.1, '#8d3f2a'], [1906, 1232, 26, 15, -0.06],
    [2056, 1236, 26, 15, 0.08, '#93412d'], [2064, 1266, 26, 15, -0.04],
    [2042, 1318, 28, 16, 0.06, '#8d3f2a'], [1926, 1338, 28, 15, -0.08],
    [1982, 1344, 30, 16, 0.04, '#a64e36'], [2018, 1340, 26, 15, -0.05],
    [1952, 1204, 28, 15, 0.02], [2014, 1208, 26, 15, -0.06, '#8d3f2a'],
    [1878, 1268, 24, 14, 0.12, '#a24a32'], [2088, 1248, 24, 14, -0.1],
    [1942, 1290, 24, 14, -0.02, '#8e3f2b'], [2018, 1266, 26, 15, 0.05],
  ];
  for (const [x, y, w, h, a, col] of ligny) drawBuildingRect(ctx, x, y, w, h, a, col);
  drawChurch(ctx, 1988, 1262, 1.22, 0.04);

  // Sombreffe dense town
  drawVillageGround(ctx, 2898, 628, 114, 82);
  drawOrchard(ctx, 2806, 610, 42, 34);
  const sombreffe: Array<[number, number, number, number, number, string?]> = [
    [2860, 610, 30, 16, 0.04], [2904, 608, 28, 16, -0.08, '#a64e36'], [2878, 642, 32, 18, 0.06],
    [2926, 646, 26, 15, 0.02, '#8d3f2a'], [2846, 642, 26, 15, -0.06],
    [2938, 618, 26, 15, 0.08], [2894, 672, 28, 15, -0.04, '#a24a32'],
    [2886, 584, 28, 15, 0.05, '#8d3f2a'],
  ];
  for (const [x, y, w, h, a, col] of sombreffe) drawBuildingRect(ctx, x, y, w, h, a, col);
  drawChurch(ctx, 2902, 632, 1.06, -0.03);

  // Brye
  drawVillageGround(ctx, 1468, 740, 92, 68);
  const brye: Array<[number, number, number, number, number, string?]> = [
    [1440, 725, 28, 16, 0.08], [1484, 728, 30, 16, -0.05, '#a64e36'], [1458, 756, 26, 15, 0.02],
    [1498, 754, 24, 14, -0.08, '#8d3f2a'], [1422, 748, 24, 14, 0.06],
    [1472, 704, 26, 14, -0.04, '#93412d'],
  ];
  for (const [x, y, w, h, a, col] of brye) drawBuildingRect(ctx, x, y, w, h, a, col);
  drawChurch(ctx, 1468, 738, 0.96, 0.04);

  // Bussy Windmill (Blücher's famous observation post)
  ctx.save();
  ctx.beginPath();
  ctx.arc(1620, 922, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#c8beaa';
  ctx.fill();
  ctx.strokeStyle = '#332b20';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = '#2b241c';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(1602, 904);
  ctx.lineTo(1638, 940);
  ctx.moveTo(1638, 904);
  ctx.lineTo(1602, 940);
  ctx.stroke();
  ctx.restore();

  // Fleurus town
  drawVillageGround(ctx, 1742, 2104, 134, 92);
  drawOrchard(ctx, 1632, 2088, 46, 38);
  const fleurus: Array<[number, number, number, number, number, string?]> = [
    [1695, 2085, 30, 18, 0.05], [1740, 2080, 32, 17, -0.06, '#a64e36'], [1786, 2096, 28, 16, 0.08],
    [1705, 2116, 30, 17, -0.04, '#8d3f2a'], [1754, 2122, 32, 18, 0.04],
    [1796, 2128, 28, 15, -0.06], [1698, 2148, 26, 15, 0.06, '#a24a32'],
    [1748, 2154, 28, 15, -0.04, '#8d3f2a'], [1718, 2056, 28, 15, 0.02],
  ];
  for (const [x, y, w, h, a, col] of fleurus) drawBuildingRect(ctx, x, y, w, h, a, col);
  drawChurch(ctx, 1742, 2106, 1.12, 0.02);

  // Secondary villages: Boignée, Balâtre, Tongrinne, Tongrenelle, Wagnelée, Point du Jour
  drawVillageGround(ctx, 2665, 1212, 62, 44);
  drawBuildingRect(ctx, 2665, 1210, 28, 16, -0.04);
  drawBuildingRect(ctx, 2694, 1222, 22, 13, 0.08, '#8d3f2a');
  drawBuildingRect(ctx, 2642, 1224, 22, 13, -0.06, '#a64d36');

  drawVillageGround(ctx, 2956, 1280, 66, 46);
  drawBuildingRect(ctx, 2955, 1280, 30, 16, 0.06);
  drawBuildingRect(ctx, 2986, 1292, 24, 14, -0.08, '#8d3f2a');
  drawBuildingRect(ctx, 2932, 1296, 22, 13, 0.04);

  drawVillageGround(ctx, 2922, 1006, 66, 46);
  drawBuildingRect(ctx, 2920, 1008, 28, 16, -0.06);
  drawBuildingRect(ctx, 2952, 1018, 22, 13, 0.05, '#a24a32');
  drawBuildingRect(ctx, 2896, 1020, 22, 13, -0.04, '#8d3f2a');

  drawBuildingRect(ctx, 2710, 1062, 26, 15, 0.04);
  drawBuildingRect(ctx, 2736, 1072, 20, 12, -0.06, '#8d3f2a');

  drawVillageGround(ctx, 848, 1262, 66, 46);
  drawBuildingRect(ctx, 845, 1265, 30, 16, 0.08);
  drawBuildingRect(ctx, 876, 1274, 24, 14, -0.06, '#a64d36');
  drawBuildingRect(ctx, 822, 1278, 22, 13, 0.04, '#8d3f2a');

  drawBuildingRect(ctx, 3260, 912, 28, 16, -0.05);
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
    const grad = ctx.createRadialGradient(
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.45,
      200,
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      WORLD_WIDTH * 0.72
    );
    grad.addColorStop(0, '#1f2124');
    grad.addColorStop(0.55, '#121316');
    grad.addColorStop(1, '#08090b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    cCtx.strokeStyle = 'rgba(200, 166, 94, 0.08)';
    cCtx.lineWidth = 1.5;
    for (let x = 0; x <= WORLD_WIDTH; x += 200) {
      cCtx.beginPath();
      cCtx.moveTo(x, 0);
      cCtx.lineTo(x, WORLD_HEIGHT);
      cCtx.stroke();
    }
    for (let y = 0; y <= WORLD_HEIGHT; y += 200) {
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(WORLD_WIDTH, y);
      cCtx.stroke();
    }
    return { preset, base, contours };
  }

  // Crisp 640 x 400 heightfield for rich 4000x2500 hillshading + contours
  const gw = 640;
  const gh = 400;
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

  const lx = -0.62;
  const ly = -0.62;
  const lz = 0.48;
  const levels = preset === 'plains' ? 10 : 14;

  for (let iy = 0; iy < gh; iy++) {
    const ym = Math.max(0, iy - 1);
    const yp = Math.min(gh - 1, iy + 1);
    for (let ix = 0; ix < gw; ix++) {
      const xm = Math.max(0, ix - 1);
      const xp = Math.min(gw - 1, ix + 1);
      const h = heights[iy * gw + ix];
      const dhdx = (heights[iy * gw + xp] - heights[iy * gw + xm]) * 6.8;
      const dhdy = (heights[yp * gw + ix] - heights[ym * gw + ix]) * 6.8;

      let nx = -dhdx;
      let ny = -dhdy;
      let nz = 1;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const ndl = Math.max(0, nx * lx + ny * ly + nz * lz);
      const shade = 0.72 + ndl * 0.56;

      let r: number;
      let g: number;
      let b: number;
      if (preset === 'ligny') {
        if (h < 0.35) {
          const t = h / 0.35;
          r = 92 + t * 22;
          g = 96 + t * 20;
          b = 62 + t * 14;
        } else if (h < 0.65) {
          const t = (h - 0.35) / 0.3;
          r = 114 + t * 26;
          g = 116 + t * 18;
          b = 76 + t * 12;
        } else {
          const t = (h - 0.65) / 0.35;
          r = 140 + t * 24;
          g = 136 + t * 18;
          b = 88 + t * 14;
        }
      } else if (preset === 'quatre_bras') {
        if (h < 0.35) {
          const t = h / 0.35;
          r = 84 + t * 22;
          g = 98 + t * 22;
          b = 60 + t * 14;
        } else if (h < 0.65) {
          const t = (h - 0.35) / 0.3;
          r = 106 + t * 26;
          g = 120 + t * 18;
          b = 74 + t * 12;
        } else {
          const t = (h - 0.65) / 0.35;
          r = 132 + t * 26;
          g = 138 + t * 18;
          b = 86 + t * 14;
        }
      } else {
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
      }

      const idx = (iy * gw + ix) * 4;
      data[idx] = Math.min(255, Math.max(0, r * shade));
      data[idx + 1] = Math.min(255, Math.max(0, g * shade));
      data[idx + 2] = Math.min(255, Math.max(0, b * shade));
      data[idx + 3] = 255;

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

  const seed =
    preset === 'quatre_bras' ? 18150616 : preset === 'ligny' ? 18150617 : preset === 'waterloo' ? 1815 : 2025;
  const rand = mulberry32(seed);
  for (let i = 0; i < 200; i++) {
    const x = rand() * WORLD_WIDTH;
    const y = rand() * WORLD_HEIGHT;
    const rad = 140 + rand() * 340;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const warm = rand() > 0.45;
    g.addColorStop(0, warm ? 'rgba(136, 118, 72, 0.06)' : 'rgba(42, 48, 30, 0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  if (preset === 'waterloo') {
    drawFields(ctx, WATERLOO_FIELDS);
    const mudPatches: Array<[number, number, number, number]> = [
      [1005 * S, 760 * S, 190 * S, 85 * S],
      [1330 * S, 775 * S, 220 * S, 95 * S],
      [885 * S, 815 * S, 160 * S, 75 * S],
      [1520 * S, 745 * S, 145 * S, 70 * S],
      [1155 * S, 795 * S, 130 * S, 65 * S],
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
    for (const wood of WATERLOO_WOODS) drawWoodland(ctx, wood);
    drawWaterlooBuildings(ctx);
  } else if (preset === 'quatre_bras') {
    drawQuatreBrasTerrain(ctx);
  } else if (preset === 'ligny') {
    drawLignyTerrain(ctx);
  }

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

  ctx.strokeStyle = 'rgba(18, 16, 12, 0.55)';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, WORLD_WIDTH - 12, WORLD_HEIGHT - 12);

  return { preset, base, contours };
}
