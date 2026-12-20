import type { BattleArrow, BattleFlag, BattlePortrait, BattleScene, BattleUnit, Keyframe, UnitKeyframeOverride } from '../types/battle';
import {
  applyDamageToDivision,
  battalion4x4,
  battalionArc,
  battalionColumns,
  battalionStaggered,
  battalionWideLine,
  brigadeCluster,
  make16BattalionDivision,
  makeArrow,
  makePresetPortrait,
  makeUnit,
  mergeUnitLayers,
  sanitizeChronicleKeyframes,
} from './formationHelpers';

const N = -Math.PI / 2;
const SO = Math.PI / 2;
const E = 0;
const W = Math.PI;
const NW = -Math.PI * 0.72;
const NE = -Math.PI * 0.28;
const SW = Math.PI * 0.72;

export function createLignyScenario(): BattleScene {
  const units: BattleUnit[] = [
    // ==================== FRENCH EMPIRE (Napoleon) ====================
    // III Corps — Vandamme (Left Wing, assaulting St-Amand)
    ...make16BattalionDivision(
      'lg-vandamme-1',
      'III Corps (Vandamme)',
      '8th Division (Lefol)',
      'france',
      'infantry',
      1315,
      1665,
      N - 0.14,
      ['1st Bde · 15th Light', '2nd Bde · 23rd Line', '3rd Bde · 37th Line', '4th Bde · 64th Line'],
      4900,
      { firing: true }
    ),
    ...make16BattalionDivision(
      'lg-vandamme-2',
      'III Corps (Vandamme)',
      '10th Division (Habert)',
      'france',
      'infantry',
      1045,
      1685,
      N + 0.12,
      ['1st Bde · 34th Line', '2nd Bde · 88th Line', '3rd Bde · 22nd Line', '4th Bde · 70th Line'],
      5100
    ),
    // 7th Division (Girard — detached from II Corps, flanking St-Amand-la-Haye)
    ...make16BattalionDivision(
      'lg-girard',
      'III Corps (Vandamme)',
      '7th Division (Girard)',
      'france',
      'infantry',
      855,
      1535,
      NE - 0.14,
      ['1st Bde · 11th Light', '2nd Bde · 4th Line', '3rd Bde · 82nd Line', '4th Bde · 100th Line'],
      4200
    ),
    makeUnit('lg-fr-art-vand', 'III Corps Battery', 'III Corps (Vandamme)', 'Corps Artillery', 'france', 'artillery', 1175, 1555, N, 240, {
      guns: 6,
      scale: 'brigade',
      firing: true,
    }),

    // d'Erlon's I Corps — Durutte's 4th Division marches onto the Wagnelée road around 17:30 and stays on the left flank at Ligny
    ...make16BattalionDivision(
      'lg-derlon-1',
      "I Corps (d'Erlon)",
      '4th Division (Durutte)',
      'france',
      'infantry',
      120,
      1180,
      E + 0.12,
      ['1st Bde · 8th Line', '2nd Bde · 29th Line', '3rd Bde · 85th Line', '4th Bde · 95th Line'],
      3900,
      {
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 17 * 60 + 20,
        waypoints: [
          { x: 480, y: 1218 },
          { x: 865, y: 1265 },
        ],
      }
    ),

    // IV Corps — Gérard (Center, storming Ligny)
    ...make16BattalionDivision(
      'lg-gerard-1',
      'IV Corps (Gérard)',
      '12th Division (Pêcheux)',
      'france',
      'infantry',
      1935,
      1635,
      N,
      ['1st Bde · 30th Line', '2nd Bde · 96th Line', '3rd Bde · 6th Light', '4th Bde · 63rd Line'],
      4800,
      { firing: true }
    ),
    ...make16BattalionDivision(
      'lg-gerard-2',
      'IV Corps (Gérard)',
      '13th Division (Vichery)',
      'france',
      'infantry',
      2145,
      1645,
      NW + 0.24,
      ['1st Bde · 59th Line', '2nd Bde · 76th Line', '3rd Bde · 48th Line', '4th Bde · 69th Line'],
      4500
    ),
    makeUnit('lg-fr-art-gerard', 'IV Corps Battery', 'IV Corps (Gérard)', 'Corps Artillery', 'france', 'artillery', 2065, 1515, N, 240, {
      guns: 6,
      scale: 'brigade',
      firing: true,
    }),

    // Imperial Guard — Napoleon's Hammer
    ...make16BattalionDivision(
      'lg-old-guard',
      'Imperial Guard',
      'Old Guard (Friant)',
      'france',
      'guard',
      1745,
      1895,
      N,
      ['1st Grenadiers', '2nd Grenadiers', '3rd Grenadiers', '1st Chasseurs'],
      5200
    ),
    ...make16BattalionDivision(
      'lg-young-guard',
      'Imperial Guard',
      'Young Guard (Duhesme)',
      'france',
      'guard',
      1465,
      1895,
      N,
      ['1st Tirailleurs', '3rd Tirailleurs', '1st Voltigeurs', '3rd Voltigeurs'],
      4300
    ),
    makeUnit('lg-fr-art-guard', 'Guard Artillery', 'Imperial Guard', 'Guard Artillery (Desvaux)', 'france', 'artillery', 1625, 1845, N, 320, {
      guns: 8,
      scale: 'division',
    }),

    // Grouchy's Reserve Cavalry (Right Wing — pinning Thielmann)
    ...make16BattalionDivision(
      'lg-pajol',
      'Right Wing (Grouchy)',
      'I Cavalry Corps (Pajol)',
      'france',
      'light_cavalry',
      2745,
      1485,
      N - 0.16,
      ['4th Hussars', '5th Hussars', '1st Lancers', '4th Chasseurs'],
      2600,
      { brigadeTypes: ['light_cavalry', 'light_cavalry', 'lancers', 'light_cavalry'] }
    ),
    ...make16BattalionDivision(
      'lg-exelmans',
      'Right Wing (Grouchy)',
      'II Cavalry Corps (Exelmans)',
      'france',
      'cavalry',
      2985,
      1495,
      NW + 0.15,
      ['5th Dragoons', '13th Dragoons', '15th Dragoons', '20th Dragoons'],
      3100
    ),
    makeUnit('lg-fr-art-grouchy', 'Horse Artillery (Grouchy)', 'Right Wing (Grouchy)', 'Corps Artillery', 'france', 'artillery', 2865, 1415, N - 0.12, 220, {
      guns: 6,
      scale: 'brigade',
    }),
    ...make16BattalionDivision(
      'lg-milhaud',
      'Reserve Cavalry',
      'IV Cavalry Corps (Milhaud)',
      'france',
      'heavy_cavalry',
      2015,
      1925,
      N,
      ['1st/4th Cuirassiers', '7th/12th Cuirassiers', '5th/10th Cuirassiers', '6th/9th Cuirassiers'],
      2900
    ),
    makeUnit('lg-fr-art-milhaud', 'IV Cav Horse Battery', 'Reserve Cavalry', 'Horse Artillery', 'france', 'artillery', 2135, 1885, N, 190, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('lg-fr-art-1', 'Grand Battery St-Amand', 'Reserve Artillery', 'Guard & III Corps Guns', 'france', 'artillery', 1325, 1525, N, 340, {
      guns: 8,
      scale: 'division',
      firing: true,
    }),
    makeUnit('lg-fr-art-2', 'Grand Battery Ligny', 'Reserve Artillery', 'Guard & IV Corps Guns', 'france', 'artillery', 1945, 1485, N, 380, {
      guns: 10,
      scale: 'division',
      firing: true,
    }),
    makeUnit('lg-nap-hq', 'Imperial HQ', 'Imperial Guard', 'Imperial Headquarters', 'france', 'hq', 1745, 2065, N, 280, {
      scale: 'battalion',
    }),

    // ==================== PRUSSIAN ARMY (Field Marshal Blücher) ====================
    // I Corps — Zieten (Frontline in St-Amand & Ligny)
    ...make16BattalionDivision(
      'lg-zieten-st',
      'I Corps (Zieten)',
      '2nd & 3rd Bdes (Pirch II / Jagow)',
      'prussia',
      'infantry',
      1215,
      1265,
      SO - 0.1,
      ['6th Infantry', '28th Infantry', '7th Infantry', '29th Infantry'],
      7400,
      { firing: true }
    ),
    ...make16BattalionDivision(
      'lg-zieten-lg',
      'I Corps (Zieten)',
      '1st & 4th Bdes (Steinmetz / Henckel)',
      'prussia',
      'infantry',
      1985,
      1235,
      SO,
      ['12th Infantry', '24th Infantry', '19th Infantry', 'Westphalian Lw.'],
      7600,
      { firing: true }
    ),
    makeUnit('lg-pr-art-stam', 'St-Amand Battery', 'I Corps (Zieten)', 'I Corps Artillery', 'prussia', 'artillery', 1345, 1215, SO - 0.08, 220, {
      guns: 6,
      scale: 'brigade',
      firing: true,
    }),

    // II Corps — Pirch I (Center-North Reserve on Brye / Bussy Heights)
    ...make16BattalionDivision(
      'lg-pirch-1',
      'II Corps (Pirch I)',
      '5th & 6th Bdes (Tippelskirch / Krafft)',
      'prussia',
      'infantry',
      1545,
      865,
      SO,
      ['2nd Infantry', '25th Infantry', '9th Infantry', '26th Infantry'],
      7800
    ),
    ...make16BattalionDivision(
      'lg-pirch-2',
      'II Corps (Pirch I)',
      '7th & 8th Bdes (Brause / Bose)',
      'prussia',
      'infantry',
      2065,
      885,
      SO,
      ['14th Infantry', '22nd Infantry', '21st Infantry', '23rd Infantry'],
      7400
    ),

    // III Corps — Thielmann (Eastern Wing around Sombreffe & Tongrinne)
    ...make16BattalionDivision(
      'lg-thielmann',
      'III Corps (Thielmann)',
      '9th–12th Bdes (Borcke / Kemphen)',
      'prussia',
      'infantry',
      2845,
      985,
      SW + 0.18,
      ['8th Infantry', '30th Infantry', '27th Infantry', 'Kurmark Lw.'],
      8200
    ),
    makeUnit('lg-pr-art-thielmann', 'III Corps Battery', 'III Corps (Thielmann)', 'III Corps Artillery', 'prussia', 'artillery', 2745, 1025, SW + 0.16, 220, {
      guns: 6,
      scale: 'brigade',
    }),
    ...make16BattalionDivision(
      'lg-pr-cav',
      'I & II Corps Cavalry',
      'Röder & Jürgass Reserve',
      'prussia',
      'cavalry',
      1785,
      965,
      SO,
      ['6th Dragoons', '1st Silesian Hussars', '2nd Silesian Uhlans', 'Brandenburg Cuir.'],
      3200,
      { brigadeTypes: ['cavalry', 'light_cavalry', 'lancers', 'heavy_cavalry'] }
    ),
    makeUnit('lg-pr-art-1', 'Bussy Ridge Battery', 'Prussian Artillery', 'I Corps Reserve Guns', 'prussia', 'artillery', 1625, 985, SO, 280, {
      guns: 8,
      scale: 'division',
      firing: true,
    }),
    makeUnit('lg-pr-art-2', 'Ligny Ridge Battery', 'Prussian Artillery', 'II Corps Reserve Guns', 'prussia', 'artillery', 2025, 1025, SO, 300, {
      guns: 8,
      scale: 'division',
      firing: true,
    }),
    makeUnit('lg-blucher-hq', 'Blücher HQ', 'Prussian Army', 'High Command (Bussy Mill)', 'prussia', 'hq', 1620, 912, SO, 260, {
      scale: 'battalion',
    }),
  ];

  const arrows: BattleArrow[] = [
    makeArrow('lg-ar-1', 'france', 'advance', 1295, 1595, 1245, 1465, 1195, 1325, 26, 'St-Amand'),
    makeArrow('lg-ar-2', 'france', 'advance', 1945, 1565, 1965, 1435, 1985, 1295, 26, 'Ligny'),
    makeArrow('lg-ar-3', 'france', 'advance', 2745, 1415, 2765, 1285, 2795, 1145, 22, 'Pinning Wing'),
  ];

  const flags: BattleFlag[] = [
    { id: 'lg-fl-fr', faction: 'france', x: 1745, y: 2015, scale: 1.05, label: 'L’Armée du Nord', style: 'standard' },
    { id: 'lg-fl-pr', faction: 'prussia', x: 1625, y: 845, scale: 1.05, label: 'Prussian Army', style: 'standard' },
    { id: 'lg-fl-stam', faction: 'prussia', x: 1195, y: 1245, scale: 0.72, style: 'pennant' },
    { id: 'lg-fl-ligny', faction: 'prussia', x: 1995, y: 1195, scale: 0.72, style: 'pennant' },
    { id: 'lg-fl-somb', faction: 'prussia', x: 2890, y: 615, scale: 0.72, style: 'pennant' },
  ];

  const portraits: BattlePortrait[] = [
    makePresetPortrait('pt-napoleon', 'napoleon', 1745, 2295, {
      scale: 0.94,
      name: 'Napoleon',
      title: 'Emperor of the French',
      attachedUnitId: 'lg-nap-hq',
      offsetX: 0,
      offsetY: 235,
    }),
    makePresetPortrait('pt-vandamme', 'vandamme', 1205, 1785, {
      scale: 0.74,
      name: 'Vandamme',
      title: 'III French Corps',
      attachedUnitId: 'lg-vandamme-1-1',
      offsetX: -125,
      offsetY: 135,
    }),
    makePresetPortrait('pt-girard', 'girard', 705, 1520, {
      scale: 0.7,
      name: 'Girard',
      title: '7th Division',
      attachedUnitId: 'lg-girard-1',
      offsetX: -145,
      offsetY: -20,
    }),
    makePresetPortrait('pt-durutte', 'durutte', 260, 1085, {
      scale: 0.74,
      name: 'General Durutte',
      title: '4th Division (I Corps)',
      attachedUnitId: 'lg-derlon-1-1',
      offsetX: -125,
      offsetY: -125,
      visible: false,
    }),
    makePresetPortrait('pt-gerard', 'gerard', 2135, 1755, {
      scale: 0.74,
      name: 'Gérard',
      title: 'IV French Corps',
      attachedUnitId: 'lg-gerard-1-1',
      offsetX: 165,
      offsetY: 125,
    }),
    makePresetPortrait('pt-grouchy', 'grouchy', 2985, 1585, {
      scale: 0.74,
      name: 'Marshal Grouchy',
      title: 'Right Wing Cavalry',
      attachedUnitId: 'lg-pajol-1',
      offsetX: 195,
      offsetY: 95,
    }),
    makePresetPortrait('pt-friant', 'friant', 1745, 2035, {
      scale: 0.7,
      name: 'Friant',
      title: 'Old Guard',
      attachedUnitId: 'lg-old-guard-1',
      offsetX: -145,
      offsetY: 115,
    }),
    makePresetPortrait('pt-blucher', 'blucher', 1620, 705, {
      scale: 0.94,
      name: 'Blücher',
      title: 'Prussian Field Marshal',
      attachedUnitId: 'lg-blucher-hq',
      offsetX: 0,
      offsetY: -195,
    }),
    makePresetPortrait('pt-zieten', 'zieten', 1055, 1145, {
      scale: 0.74,
      name: 'Zieten',
      title: 'I Prussian Corps',
      attachedUnitId: 'lg-zieten-st-1',
      offsetX: -155,
      offsetY: -115,
    }),
    makePresetPortrait('pt-pirch', 'pirch', 2215, 765, {
      scale: 0.74,
      name: 'Pirch I',
      title: 'II Prussian Corps',
      attachedUnitId: 'lg-pirch-2-1',
      offsetX: 155,
      offsetY: -115,
    }),
    makePresetPortrait('pt-thielmann', 'thielmann', 3015, 865, {
      scale: 0.74,
      name: 'Thielmann',
      title: 'III Prussian Corps',
      attachedUnitId: 'lg-thielmann-1',
      offsetX: 175,
      offsetY: -105,
    }),
    makePresetPortrait('pt-gneisenau', 'gneisenau', 1395, 635, {
      scale: 0.72,
      name: 'Gneisenau',
      title: 'Chief of Staff',
      attachedUnitId: 'lg-pirch-1-1',
      offsetX: -145,
      offsetY: -205,
    }),
  ];

  return {
    mapPreset: 'ligny',
    title: 'Battle of Ligny',
    subtitle: '16 June 1815',
    units,
    arrows,
    flags,
    portraits,
    labels: [],
    burnSites: [
      { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 0.9 },
      { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 0.95 },
    ],
    decals: [],
    keyframes: [
      {
        id: 'lg-kf-1',
        timeLabel: '14:30',
        title: 'Opening Dispositions',
        caption: 'Napoleon launches Vandamme against St-Amand and Gérard against Ligny along the Ligne Brook while Grouchy pins Thielmann on the east flank.',
        duration: 5.5,
        units: {},
        arrows,
        burnSites: [
          { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 0.9 },
          { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 0.95 },
        ],
        portraitVisibility: { 'pt-derlon': false },
      },
    ],
  };
}

export function createLignyChronicleScenario(): BattleScene {
  const base = createLignyScenario();

  const kf1Units: Record<string, UnitKeyframeOverride> = {
    ...battalion4x4('lg-vandamme-1', 1295, 1615, N - 0.14, { firing: true }),
    ...battalion4x4('lg-vandamme-2', 1025, 1665, N + 0.12),
    ...battalion4x4('lg-girard', 865, 1495, NE - 0.12),
    ...battalionColumns('lg-derlon-1', 120, 1180, E + 0.1, { twoByTwo: true, visible: false }),
    ...battalion4x4('lg-gerard-1', 1945, 1585, N, { firing: true }),
    ...battalion4x4('lg-gerard-2', 2145, 1615, NW + 0.22),
    ...battalion4x4('lg-old-guard', 1745, 1895, N),
    ...battalion4x4('lg-young-guard', 1465, 1895, N),
    ...battalion4x4('lg-pajol', 2745, 1465, N - 0.16, { isCav: true, firing: false }),
    ...battalion4x4('lg-exelmans', 2985, 1475, NW + 0.15, { isCav: true }),
    ...battalion4x4('lg-milhaud', 2015, 1925, N, { isCav: true, firing: false }),
    ...brigadeCluster('lg-zieten-st', 1, 1115, 1345, SO - 0.2, { firing: true, status: 'engaged' }),
    ...brigadeCluster('lg-zieten-st', 5, 1195, 1335, SO - 0.08, { firing: true, status: 'engaged' }),
    ...brigadeCluster('lg-zieten-st', 9, 1265, 1325, SO + 0.08, { firing: true, status: 'engaged' }),
    ...brigadeCluster('lg-zieten-st', 13, 1215, 1215, SO, { firing: true }),
    ...brigadeCluster('lg-zieten-lg', 1, 1925, 1285, SO - 0.12, { firing: true, status: 'engaged' }),
    ...brigadeCluster('lg-zieten-lg', 5, 1995, 1295, SO, { firing: true, status: 'engaged' }),
    ...brigadeCluster('lg-zieten-lg', 9, 2065, 1285, SO + 0.12, { firing: true, status: 'engaged' }),
    ...brigadeCluster('lg-zieten-lg', 13, 1995, 1185, SO, { firing: true }),
  };

  // Total duration of kfs.slice(0, -1) = 320 seconds (5m 20s real-time pacing at 1x)
  const keyframes: Keyframe[] = [
    {
      id: 'lg-kf-1',
      timeLabel: '14:30',
      title: 'Three Signal Shots Open Ligny',
      caption:
        'At 14:30, three cannon shots from Napoleon’s Guard artillery open the battle. Vandamme’s III Corps advances against St-Amand while Gérard’s IV Corps marches directly on the stone houses and walled farmyards of Ligny.',
      duration: 24,
      camera: { x: 1860, y: 1420, zoom: 0.42 },
      units: kf1Units,
      arrows: base.arrows,
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 0.9 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 0.95 },
      ],
      portraitVisibility: { 'pt-durutte': false, 'pt-girard': true, 'pt-blucher': true },
      flagFactions: { 'lg-fl-stam': 'prussia', 'lg-fl-ligny': 'prussia', 'lg-fl-somb': 'prussia' },
      bursts: [
        { kind: 'cannon', x1: 1325, y1: 1525, x2: 1205, y2: 1325, atT: 0.15 },
        { kind: 'cannon', x1: 1945, y1: 1485, x2: 1995, y2: 1275, atT: 0.35 },
        { kind: 'cannon', x1: 1175, y1: 1555, x2: 1145, y2: 1345, atT: 0.62 },
        { kind: 'cannon', x1: 2065, y1: 1515, x2: 2025, y2: 1285, atT: 0.8 },
      ],
      decals: [
        { kind: 'crater', x: 1205, y: 1325, radius: 24, alpha: 0.76, atT: 0.25 },
        { kind: 'crater', x: 1995, y: 1275, radius: 26, alpha: 0.78, atT: 0.45 },
      ],
    },
    {
      id: 'lg-kf-2',
      timeLabel: '15:15',
      title: 'Vandamme Storms St-Amand',
      caption:
        'Lefol and Habert force their way into St-Amand’s gardens and orchards as Girard’s 7th Division swings around the western edge through St-Amand-la-Haye against Zieten’s stubborn defenders.',
      duration: 24,
      camera: { x: 1220, y: 1380, zoom: 0.56 },
      units: mergeUnitLayers(
        {
          ...brigadeCluster('lg-vandamme-1', 1, 1185, 1385, N - 0.1, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-vandamme-1', 5, 1255, 1375, N - 0.15, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-vandamme-1', 9, 1205, 1455, N, { firing: false }),
          ...brigadeCluster('lg-vandamme-1', 13, 1275, 1445, N, { firing: false }),
          'lg-fr-art-vand': { x: 1125, y: 1475, angle: N, firing: true, targetUnitId: 'lg-zieten-st-1' },
          ...battalionArc('lg-vandamme-2', 1105, 1515, N + 0.12, { curve: 12, firing: true }),
          ...battalionArc('lg-girard', 985, 1385, NE - 0.2, { curve: 12, firing: true, status: 'engaged' }),
          'lg-pr-art-stam': { x: 1325, y: 1195, angle: SO - 0.08, firing: true, targetUnitId: 'lg-vandamme-1-1' },
          // Gérard IV Corps advances steadily toward Ligny (NO standing still!)
          ...battalionColumns('lg-gerard-1', 1942, 1468, N, { twoByTwo: true, firing: false }),
          ...battalionColumns('lg-gerard-2', 2098, 1482, NW + 0.18, { twoByTwo: true, firing: false }),
          'lg-fr-art-gerard': { x: 2070, y: 1495, angle: N, firing: true, targetUnitId: 'lg-zieten-lg-1' },
        },
        applyDamageToDivision('lg-zieten-st', 462, 0.78, 72, 68, 'engaged'),
      ),
      arrows: [
        makeArrow('lg-a2', 'france', 'charge', 945, 1525, 1025, 1435, 1125, 1345, 24, 'Girard Flank', true),
        makeArrow('lg-a2-ger', 'france', 'advance', 1995, 1585, 2005, 1515, 2015, 1435, 22, 'IV Corps', true),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.4 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.2 },
      ],
      flagFactions: { 'lg-fl-stam': 'france', 'lg-fl-ligny': 'prussia', 'lg-fl-somb': 'prussia' },
      bursts: [
        { kind: 'volley', x1: 1125, y1: 1335, x2: 1265, y2: 1335, atT: 0.22 },
        { kind: 'bayonet', x1: 1185, y1: 1365, x2: 1195, y2: 1335, atT: 0.42 },
        { kind: 'blood', x1: 1195, y1: 1335, atT: 0.54 },
        { kind: 'canister', x1: 1325, y1: 1195, x2: 1255, y2: 1365, atT: 0.74 },
      ],
      decals: [
        { kind: 'blood', x: 1195, y: 1335, radius: 36, alpha: 0.88, angle: -1.5, atT: 0.45 },
        { kind: 'blood', x: 1255, y: 1360, radius: 28, alpha: 0.82, angle: 1.8, atT: 0.76 },
      ],
    },
    {
      id: 'lg-kf-3',
      timeLabel: '16:05',
      title: 'Girard Mortally Wounded at La Haye',
      caption:
        'A savage hand-to-hand struggle engulfs La Haye and St-Amand-la-Haye. General Girard falls mortally wounded while leading his 7th Division as Pirch I rushes fresh Prussian battalions downhill and Gérard closes on the Ligne Brook.',
      duration: 24,
      camera: { x: 1460, y: 1290, zoom: 0.48 },
      units: mergeUnitLayers(
        {
          ...battalionStaggered('lg-girard', 1025, 1365, NE - 0.15, { firing: true, status: 'engaged' }),
          ...battalionArc('lg-pirch-1', 1295, 1085, SO + 0.12, { curve: 12, firing: true }),
          'lg-fr-art-vand': { x: 1145, y: 1438, angle: N, firing: true, targetUnitId: 'lg-pirch-1-1' },
          // Gérard reaches the southern houses & brook edge of Ligny before storming in!
          ...battalionColumns('lg-gerard-1', 1938, 1378, N, { twoByTwo: true, firing: true, status: 'engaged', targetUnitId: 'lg-zieten-lg-1' }),
          ...battalionColumns('lg-gerard-2', 2068, 1388, NW + 0.14, { twoByTwo: true, firing: true, status: 'engaged', targetUnitId: 'lg-zieten-lg-9' }),
          'lg-fr-art-gerard': { x: 2072, y: 1458, angle: N, firing: true, targetUnitId: 'lg-zieten-lg-1' },
        },
        applyDamageToDivision('lg-girard', 262, 0.64, 58, 52, 'engaged'),
      ),
      portraitVisibility: { 'pt-girard': false, 'pt-derlon': false, 'pt-blucher': true },
      arrows: [
        makeArrow('lg-a-p1', 'prussia', 'advance', 1505, 895, 1415, 995, 1315, 1085, 22, 'Pirch I', true),
        makeArrow('lg-a-g3', 'france', 'advance', 2015, 1475, 2005, 1415, 1995, 1355, 22, 'Gérard Advances', true),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.45 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.3 },
      ],
      bursts: [
        { kind: 'volley', x1: 1095, y1: 1305, x2: 1245, y2: 1295, atT: 0.25 },
        { kind: 'bayonet', x1: 1045, y1: 1355, x2: 1095, y2: 1325, atT: 0.45 },
        { kind: 'blood', x1: 1045, y1: 1345, atT: 0.58 },
        { kind: 'cannon', x1: 1625, y1: 985, x2: 1255, y2: 1365, atT: 0.78 },
      ],
      decals: [{ kind: 'blood', x: 1045, y: 1345, radius: 38, alpha: 0.9, angle: -0.9, atT: 0.48 }],
    },
    {
      id: 'lg-kf-4',
      timeLabel: '16:35',
      title: 'Gérard’s Whole Corps Enters Ligny',
      caption:
        'Both divisions of Gérard’s IV Corps — Pêcheux on the west and Vichery on the east — surge across the Ligne Brook straight into burning Ligny, committing all 32 battalions to brutal street fighting.',
      duration: 24,
      camera: { x: 1995, y: 1285, zoom: 0.62 },
      units: mergeUnitLayers(
        {
          // Pêcheux (lg-gerard-1) pushes directly INTO western/central Ligny village
          ...brigadeCluster('lg-gerard-1', 1, 1932, 1302, N - 0.06, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-1', 5, 1978, 1296, N + 0.04, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-1', 9, 1938, 1344, N, { firing: false, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-1', 13, 1986, 1342, N, { firing: false, status: 'engaged' }),
          // Vichery (lg-gerard-2) pushes directly INTO eastern/central Ligny village (NOT left outside!)
          ...brigadeCluster('lg-gerard-2', 1, 2024, 1298, N - 0.08, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 5, 2064, 1304, N - 0.14, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 9, 2026, 1344, N - 0.05, { firing: false, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 13, 2068, 1348, N - 0.12, { firing: false, status: 'engaged' }),
          'lg-fr-art-gerard': { x: 2075, y: 1428, angle: N - 0.08, firing: true, targetUnitId: 'lg-zieten-lg-1' },
          ...battalionArc('lg-pirch-2', 2065, 1085, SO, { curve: 12, firing: true }),
        },
        applyDamageToDivision('lg-gerard-1', 300, 0.78, 76, 70, 'engaged'),
        applyDamageToDivision('lg-gerard-2', 281, 0.8, 78, 72, 'engaged'),
        applyDamageToDivision('lg-zieten-lg', 475, 0.72, 70, 64, 'engaged'),
      ),
      arrows: [
        makeArrow('lg-a-lig1', 'france', 'charge', 1945, 1505, 1955, 1405, 1962, 1288, 24, 'Pêcheux', true),
        makeArrow('lg-a-lig2', 'france', 'charge', 2115, 1525, 2075, 1415, 2044, 1290, 24, 'Vichery', true),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.35 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.65 },
        { id: 'lg-bn-lig2', x: 2035, y: 1235, intensity: 1.25 },
      ],
      bursts: [
        { kind: 'volley', x1: 1932, y1: 1272, x2: 2062, y2: 1272, atT: 0.18 },
        { kind: 'bayonet', x1: 1986, y1: 1298, x2: 1992, y2: 1258, atT: 0.36 },
        { kind: 'blood', x1: 1995, y1: 1275, atT: 0.46 },
        { kind: 'canister', x1: 2025, y1: 1025, x2: 2022, y2: 1285, atT: 0.68 },
        { kind: 'blood', x1: 2042, y1: 1285, atT: 0.8 },
      ],
      decals: [
        { kind: 'blood', x: 1995, y: 1275, radius: 42, alpha: 0.92, angle: -1.5, atT: 0.36 },
        { kind: 'blood', x: 2044, y: 1286, radius: 34, alpha: 0.88, angle: -1.7, atT: 0.72 },
        { kind: 'crater', x: 1995, y: 1335, radius: 24, alpha: 0.8, atT: 0.65 },
      ],
    },
    {
      id: 'lg-kf-5',
      timeLabel: '17:05',
      title: 'Inferno Inside Ligny Village',
      caption:
        'All 32 battalions of Gérard’s IV Corps wrestle room-to-room with Steinmetz and Henckel inside burning Ligny, trading point-blank volleys and bayonet charges across the churchyard and sunken brook.',
      duration: 24,
      camera: { x: 1995, y: 1265, zoom: 0.68 },
      units: mergeUnitLayers(
        {
          // Both IV Corps divisions pushed deep inside the village center (1925–2060, 1225–1335)
          ...brigadeCluster('lg-gerard-1', 1, 1930, 1258, N, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-1', 5, 1974, 1252, N + 0.06, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-1', 9, 1936, 1306, N, { firing: false, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-1', 13, 1982, 1302, N + 0.04, { firing: false, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 1, 2018, 1254, N - 0.05, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 5, 2058, 1260, N - 0.1, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 9, 2020, 1304, N - 0.04, { firing: false, status: 'engaged' }),
          ...brigadeCluster('lg-gerard-2', 13, 2058, 1308, N - 0.08, { firing: false, status: 'engaged' }),
          'lg-fr-art-gerard': { x: 2074, y: 1392, angle: N - 0.06, firing: true, targetUnitId: 'lg-zieten-lg-1' },
          ...brigadeCluster('lg-zieten-lg', 1, 1928, 1218, SO, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-zieten-lg', 5, 1976, 1212, SO, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-zieten-lg', 9, 2022, 1216, SO, { firing: true, status: 'engaged' }),
          ...brigadeCluster('lg-zieten-lg', 13, 2060, 1222, SO - 0.08, { firing: true, status: 'engaged' }),
        },
        applyDamageToDivision('lg-gerard-1', 300, 0.64, 66, 58, 'engaged'),
        applyDamageToDivision('lg-gerard-2', 281, 0.68, 68, 62, 'engaged'),
        applyDamageToDivision('lg-zieten-lg', 475, 0.6, 58, 52, 'engaged'),
      ),
      arrows: [makeArrow('lg-a-lig-in', 'france', 'charge', 1995, 1345, 1995, 1285, 1995, 1230, 26, 'Churchyard', true)],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.3 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.75 },
        { id: 'lg-bn-lig2', x: 2035, y: 1235, intensity: 1.4 },
      ],
      bursts: [
        { kind: 'bayonet', x1: 1955, y1: 1255, x2: 1955, y2: 1225, atT: 0.16 },
        { kind: 'volley', x1: 1928, y1: 1236, x2: 2062, y2: 1236, atT: 0.34 },
        { kind: 'blood', x1: 1986, y1: 1245, atT: 0.44 },
        { kind: 'bayonet', x1: 2035, y1: 1255, x2: 2035, y2: 1225, atT: 0.62 },
        { kind: 'blood', x1: 2035, y1: 1242, atT: 0.76 },
      ],
      decals: [
        { kind: 'blood', x: 1962, y: 1242, radius: 40, alpha: 0.92, angle: -1.5, atT: 0.32 },
        { kind: 'blood', x: 2038, y: 1244, radius: 38, alpha: 0.9, angle: -1.4, atT: 0.68 },
      ],
    },
    {
      id: 'lg-kf-6',
      timeLabel: '17:30',
      title: 'd’Erlon Appears on the Wagnelée Road',
      caption:
        'A massive column suddenly emerges along the western Wagnelée road, alarming Vandamme’s left flank—it is Durutte’s 4th Division of d’Erlon’s I Corps, wandering blindly between Quatre Bras and Ligny!',
      duration: 26,
      camera: { x: 960, y: 1240, zoom: 0.48 },
      units: {
        ...battalionColumns('lg-derlon-1', 560, 1225, E + 0.08, { twoByTwo: true, visible: true }),
        ...battalionWideLine('lg-pirch-1', 1245, 1185, SO + 0.14, { curve: 10, firing: true, status: 'engaged' }),
        ...battalion4x4('lg-young-guard', 1325, 1525, N - 0.12),
        ...battalionWideLine('lg-thielmann', 2795, 1145, SW + 0.16, { curve: 10, firing: true }),
        'lg-pr-art-thielmann': { x: 2715, y: 1125, angle: SW + 0.16, firing: true },
        ...battalionArc('lg-pajol', 2765, 1295, N - 0.1, { isCav: true, curve: 12, firing: false }),
        'lg-fr-art-grouchy': { x: 2855, y: 1325, angle: N - 0.1, firing: true },
      },
      portraitVisibility: { 'pt-girard': false, 'pt-durutte': true, 'pt-blucher': true },
      arrows: [
        makeArrow('lg-a-der1', 'france', 'advance', 160, 1185, 360, 1205, 580, 1228, 26, 'Durutte 4th Div', true),
        makeArrow('lg-a3', 'prussia', 'advance', 1545, 925, 1385, 1065, 1265, 1215, 24, 'Blücher Counterattack', true),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.4 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.6 },
      ],
      flagFactions: { 'lg-fl-stam': 'prussia', 'lg-fl-ligny': 'prussia', 'lg-fl-somb': 'prussia' },
      bursts: [
        { kind: 'volley', x1: 1185, y1: 1235, x2: 1315, y2: 1235, atT: 0.4 },
        { kind: 'blood', x1: 1245, y1: 1245, atT: 0.6 },
      ],
      decals: [{ kind: 'blood', x: 1245, y: 1245, radius: 34, alpha: 0.86, angle: 1.6, atT: 0.55 }],
    },
    {
      id: 'lg-kf-7',
      timeLabel: '18:05',
      title: 'Durutte Deploys at Wagnelée',
      caption:
        'Reaching Wagnelée ahead of the rest of I Corps, General Durutte deploys his 4th Division in a wide two-rank battleline to anchor Vandamme’s left flank and hold the western approaches.',
      duration: 24,
      camera: { x: 880, y: 1240, zoom: 0.5 },
      units: {
        ...battalionWideLine('lg-derlon-1', 865, 1265, E + 0.04, { visible: true, firing: false, status: 'steady' }),
        ...battalionWideLine('lg-young-guard', 1245, 1415, N, { firing: true, status: 'engaged' }),
      },
      portraitVisibility: { 'pt-girard': false, 'pt-durutte': true, 'pt-blucher': true },
      arrows: [
        makeArrow('lg-a-der-h', 'france', 'advance', 580, 1228, 720, 1246, 855, 1262, 22, 'Durutte Holds', true),
        makeArrow('lg-a4', 'france', 'advance', 1325, 1525, 1285, 1465, 1245, 1415, 22, 'Young Guard', true),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.35 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.5 },
      ],
      bursts: [
        { kind: 'volley', x1: 1165, y1: 1365, x2: 1295, y2: 1365, atT: 0.35 },
        { kind: 'blood', x1: 1235, y1: 1355, atT: 0.58 },
      ],
      decals: [{ kind: 'blood', x: 1235, y: 1355, radius: 32, alpha: 0.84, angle: -1.5, atT: 0.55 }],
    },
    {
      id: 'lg-kf-8',
      timeLabel: '18:35',
      title: 'Durutte Secures the Western Flank',
      caption:
        'General Durutte holds his position firmly at Wagnelée overlooking St-Amand-la-Haye, shielding Vandamme’s left while Grouchy intensifies cavalry pressure against Thielmann on the east flank.',
      duration: 24,
      camera: { x: 1760, y: 1240, zoom: 0.42 },
      units: {
        ...battalionWideLine('lg-derlon-1', 905, 1272, NE + 0.08, { visible: true, firing: false, status: 'steady' }),
        ...battalionArc('lg-pajol', 2745, 1215, N - 0.14, { isCav: true, curve: 12, charging: true, firing: false }),
        ...battalionArc('lg-exelmans', 2925, 1255, NW + 0.12, { isCav: true, curve: 12, charging: true, firing: false }),
        'lg-fr-art-grouchy': { x: 2845, y: 1265, angle: N - 0.1, firing: true },
        ...battalionWideLine('lg-thielmann', 2795, 1085, SW + 0.18, { curve: 10, firing: true }),
        'lg-pr-art-thielmann': { x: 2705, y: 1065, angle: SW + 0.16, firing: true },
      },
      portraitVisibility: { 'pt-girard': false, 'pt-durutte': true, 'pt-blucher': true },
      arrows: [
        makeArrow('lg-a-gr', 'france', 'charge', 2825, 1345, 2815, 1265, 2795, 1155, 22, 'Grouchy', true),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.3 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.5 },
      ],
      bursts: [
        { kind: 'charge', x1: 2775, y1: 1145, atT: 0.45 },
        { kind: 'blood', x1: 2785, y1: 1135, atT: 0.65 },
      ],
      decals: [{ kind: 'blood', x: 2785, y: 1135, radius: 34, alpha: 0.86, angle: -1.4, atT: 0.6 }],
    },
    {
      id: 'lg-kf-9',
      timeLabel: '19:00',
      title: 'Summer Storm Breaks Over the Field',
      caption:
        'Thunder and torrential rain sweep the Sombreffe valley. With Durutte guarding the western edge, Napoleon forms the Old Guard, Guard Artillery, and Milhaud’s cuirassiers for the decisive blow.',
      duration: 24,
      camera: { x: 1860, y: 1460, zoom: 0.48 },
      units: {
        ...battalionWideLine('lg-derlon-1', 935, 1262, NE + 0.12, { visible: true, firing: false, status: 'steady' }),
        ...battalionColumns('lg-old-guard', 1865, 1565, N),
        'lg-fr-art-guard': { x: 1755, y: 1585, angle: N, firing: true },
        ...battalion4x4('lg-milhaud', 2025, 1595, N, { isCav: true, firing: false }),
        'lg-fr-art-milhaud': { x: 2125, y: 1585, angle: N, firing: true },
        ...battalionWideLine('lg-young-guard', 1245, 1415, N, { firing: true, status: 'engaged' }),
      },
      arrows: [makeArrow('lg-a5', 'france', 'advance', 1765, 1865, 1825, 1715, 1885, 1525, 28, 'Imperial Guard', true)],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.2 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.45 },
      ],
    },
    {
      id: 'lg-kf-10',
      timeLabel: '19:45',
      title: 'The Guard Breaks Ligny',
      caption:
        'Under cover of the storm, Friant’s Old Guard grenadiers and Milhaud’s heavy cuirassiers smash straight through the burning ruins of Ligny past Gérard’s exhausted battalions and split the Prussian center in two!',
      duration: 24,
      camera: { x: 1945, y: 1185, zoom: 0.56 },
      units: mergeUnitLayers(
        {
          ...battalionArc('lg-old-guard', 1945, 1145, N, { curve: 12, firing: true, status: 'engaged' }),
          ...battalionArc('lg-milhaud', 1985, 1025, N, { isCav: true, curve: 12, charging: true, firing: false, status: 'engaged' }),
          ...battalionStaggered('lg-zieten-lg', 1985, 925, SO, { firing: false }),
          ...battalionStaggered('lg-pirch-2', 2165, 865, SO, { firing: true }),
        },
        applyDamageToDivision('lg-zieten-lg', 475, 0.38, 28, 24, 'routing'),
      ),
      arrows: [makeArrow('lg-a6', 'france', 'charge', 1925, 1525, 1945, 1285, 1975, 995, 32, 'Guard Breakthrough', true)],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.1 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.6 },
      ],
      flagFactions: { 'lg-fl-stam': 'france', 'lg-fl-ligny': 'france', 'lg-fl-somb': 'prussia' },
      bursts: [
        { kind: 'charge', x1: 1975, y1: 1035, atT: 0.28 },
        { kind: 'volley', x1: 1865, y1: 1115, x2: 2045, y2: 1115, atT: 0.48 },
        { kind: 'bayonet', x1: 1945, y1: 1135, x2: 1975, y2: 1085, atT: 0.65 },
        { kind: 'blood', x1: 1975, y1: 1055, atT: 0.78 },
      ],
      decals: [{ kind: 'blood', x: 1975, y: 1055, radius: 44, alpha: 0.92, angle: -1.5, atT: 0.55 }],
    },
    {
      id: 'lg-kf-11',
      timeLabel: '20:25',
      title: 'Blücher Unhorsed & Missing',
      caption:
        'Leading a desperate cavalry countercharge to stem the Guard, 72-year-old Field Marshal Blücher has his horse shot beneath him and is trampled by French cuirassiers! Temporarily missing, command falls to Chief of Staff Gneisenau.',
      duration: 24,
      camera: { x: 1845, y: 1015, zoom: 0.58 },
      units: mergeUnitLayers(
        {
          ...battalionArc('lg-pr-cav', 1885, 985, SO, { isCav: true, charging: true, firing: false, status: 'engaged' }),
          ...battalionArc('lg-milhaud', 1925, 1025, N, { isCav: true, charging: true, firing: false }),
        },
        applyDamageToDivision('lg-pr-cav', 200, 0.54, 48, 42, 'wavering'),
      ),
      arrows: [],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 1.0 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.4 },
      ],
      portraitVisibility: { 'pt-girard': false, 'pt-durutte': true, 'pt-blucher': false },
      bursts: [
        { kind: 'charge', x1: 1895, y1: 1015, atT: 0.35 },
        { kind: 'blood', x1: 1895, y1: 1015, atT: 0.55 },
      ],
      decals: [{ kind: 'blood', x: 1895, y: 1015, radius: 40, alpha: 0.9, angle: 1.6, atT: 0.5 }],
    },
    {
      id: 'lg-kf-12',
      timeLabel: '20:45',
      title: 'Prussians Disengage from the Heights',
      caption:
        'As darkness falls over the smoking brook, Röder’s cavalry and Pirch I’s rearguard screen the battered infantry pulling off the Bussy heights toward Tilly and Gembloux.',
      duration: 22,
      camera: { x: 2040, y: 920, zoom: 0.45 },
      units: {
        ...battalionStaggered('lg-pr-cav', 1925, 865, SO, { isCav: true, firing: false }),
        ...battalionColumns('lg-zieten-st', 1425, 765, N + 0.14, { firing: false }),
        ...battalionColumns('lg-zieten-lg', 1985, 775, N + 0.08, { firing: false }),
        ...battalionColumns('lg-pirch-1', 1645, 795, N + 0.18, { firing: false }),
        ...battalionColumns('lg-pirch-2', 2285, 755, N, { firing: false }),
        ...battalionWideLine('lg-derlon-1', 1025, 1225, NE + 0.08, { visible: true, firing: false, status: 'steady' }),
        'lg-pr-art-stam': { x: 1465, y: 815, angle: SO, firing: false },
        'lg-pr-art-1': { x: 1685, y: 845, angle: SO, firing: false },
        'lg-pr-art-2': { x: 2045, y: 835, angle: SO, firing: false },
        'lg-fr-art-gerard': { x: 2055, y: 1245, angle: N, firing: false },
        'lg-fr-art-vand': { x: 1215, y: 1325, angle: N, firing: false },
        'lg-fr-art-guard': { x: 1865, y: 1265, angle: N, firing: false },
      },
      arrows: [makeArrow('lg-a-dis', 'prussia', 'retreat', 1645, 925, 1785, 795, 1985, 675, 22, 'Rearguard', false)],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 0.95 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.3 },
      ],
    },
    {
      id: 'lg-kf-13',
      timeLabel: '21:05',
      title: 'Gneisenau Orders the Retreat to Wavre',
      caption:
        'In a fateful decision that seals the campaign, Gneisenau refuses to fall back east to Liège and instead directs all three Prussian corps north toward Wavre—keeping them within supporting distance of Wellington.',
      duration: 24,
      camera: { x: 2145, y: 860, zoom: 0.42 },
      units: {
        ...battalionColumns('lg-zieten-st', 1425, 585, N + 0.14, { firing: false }),
        ...battalionColumns('lg-zieten-lg', 1985, 595, N + 0.08, { firing: false }),
        ...battalionColumns('lg-pirch-1', 1645, 625, N + 0.18, { firing: false }),
        ...battalionColumns('lg-pirch-2', 2285, 635, N, { firing: false }),
        ...battalionArc('lg-thielmann', 2795, 765, SW + 0.25, { curve: 10, firing: false }),
        'lg-pr-art-stam': { x: 1465, y: 635, angle: N + 0.12, firing: false },
        'lg-pr-art-1': { x: 1685, y: 665, angle: N + 0.12, firing: false },
        'lg-pr-art-2': { x: 2045, y: 645, angle: N + 0.08, firing: false },
        'lg-pr-art-thielmann': { x: 2745, y: 745, angle: SW + 0.2, firing: false },
      },
      arrows: [
        makeArrow('lg-a7', 'prussia', 'retreat', 1645, 865, 2065, 645, 2865, 385, 26, 'Retreat North to Wavre', false),
        makeArrow('lg-a8', 'prussia', 'retreat', 2845, 965, 2885, 685, 2925, 365, 22, undefined, false),
      ],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 0.95 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.2 },
      ],
    },
    {
      id: 'lg-kf-14',
      timeLabel: '21:30',
      title: 'Blücher Rescued · French Victory',
      caption:
        'Aide Nostitz rescues the bruised Blücher from the dark field. Napoleon has won his last tactical victory—with Durutte securing the western flank—yet the Prussian army escapes intact toward Wavre, setting the stage for Waterloo two days later.',
      duration: 24,
      camera: { x: 2040, y: 1180, zoom: 0.4 },
      units: {
        ...battalionWideLine('lg-old-guard', 1925, 1125, N, { firing: false }),
        ...battalionWideLine('lg-young-guard', 1325, 1285, N, { firing: false }),
        ...battalionWideLine('lg-derlon-1', 1025, 1225, N + 0.14, { visible: true, firing: false }),
      },
      portraitVisibility: { 'pt-girard': false, 'pt-durutte': true, 'pt-blucher': true },
      arrows: [],
      burnSites: [
        { id: 'lg-bn-stam', x: 1195, y: 1315, intensity: 0.9 },
        { id: 'lg-bn-lig', x: 1995, y: 1265, intensity: 1.1 },
      ],
    },
  ];

  return {
    ...base,
    title: 'Battle of Ligny',
    subtitle: 'Chronicle · 16 June 1815',
    units: base.units.map((u) => (kf1Units[u.id] ? { ...u, ...kf1Units[u.id] } : u)),
    arrows: keyframes[0].arrows ?? [],
    burnSites: keyframes[0].burnSites ?? [],
    keyframes: sanitizeChronicleKeyframes(base.units, keyframes),
    portraits: base.portraits.map((p) => (p.id === 'pt-durutte' ? { ...p, visible: false, fadeOpacity: 0 } : p)),
  };
}
