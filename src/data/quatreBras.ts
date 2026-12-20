import type { BattleArrow, BattleFlag, BattlePortrait, BattleScene, BattleUnit, Keyframe, UnitKeyframeOverride } from '../types/battle';
import {
  applyDamageToDivision,
  battalion4x4,
  battalionArc,
  battalionColumns,
  battalionSquares,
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
const NW = -Math.PI * 0.72;
const SE = Math.PI * 0.28;

export function createQuatreBrasScenario(): BattleScene {
  const units: BattleUnit[] = [
    // ==================== FRENCH LEFT WING (Marshal Ney) ====================
    // II Corps (Reille) & Cavalry
    ...make16BattalionDivision(
      'qb-bachelu',
      'II Corps (Reille)',
      '5th Division (Bachelu)',
      'france',
      'infantry',
      2440,
      1690,
      N - 0.14,
      ['1st Bde · 2nd Light', '2nd Bde · 61st Line', '3rd Bde · 72nd Line', '4th Bde · 108th Line'],
      4900
    ),
    ...make16BattalionDivision(
      'qb-foy',
      'II Corps (Reille)',
      '9th Division (Foy)',
      'france',
      'infantry',
      2065,
      1745,
      N,
      ['1st Bde · 92nd Line', '2nd Bde · 93rd Line', '3rd Bde · 4th Light', '4th Bde · 100th Line'],
      5200
    ),
    ...make16BattalionDivision(
      'qb-jerome',
      'II Corps (Reille)',
      '6th Division (Jérôme)',
      'france',
      'infantry',
      1720,
      1935,
      N + 0.18,
      ['1st Bde · 1st Light', '2nd Bde · 3rd Line', '3rd Bde · 1st Line', '4th Bde · 2nd Line'],
      7600,
      { visible: true }
    ),
    ...make16BattalionDivision(
      'qb-pire',
      'II Corps (Reille)',
      '2nd Cavalry Div (Piré)',
      'france',
      'light_cavalry',
      2680,
      1525,
      NW + 0.12,
      ['1st Chasseurs', '6th Chasseurs', '5th Lancers', '6th Lancers'],
      1950,
      { brigadeTypes: ['light_cavalry', 'light_cavalry', 'lancers', 'lancers'] }
    ),
    ...make16BattalionDivision(
      'qb-kellermann',
      'III Cavalry Corps (Kellermann)',
      "11th Div (L'Héritier)",
      'france',
      'heavy_cavalry',
      2120,
      2065,
      N,
      ['2nd/7th Dragoons', '8th Cuirassiers', '11th Cuirassiers', '1st Carabiniers'],
      1800,
      { brigadeTypes: ['cavalry', 'heavy_cavalry', 'heavy_cavalry', 'heavy_cavalry'] }
    ),
    // Rest of d'Erlon's I Corps — marches up the southern Charleroi/Frasnes road in the final stage (20:00–21:00)
    ...make16BattalionDivision(
      'qb-derlon-1',
      "I Corps (d'Erlon)",
      '2nd Division (Donzelot)',
      'france',
      'infantry',
      2115,
      2445,
      N,
      ['1st Bde · 13th Light', '2nd Bde · 17th Line', '3rd Bde · 19th Line', '4th Bde · 51st Line'],
      5100,
      {
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 20 * 60,
        waypoints: [
          { x: 2115, y: 2225 },
          { x: 2115, y: 2025 },
        ],
      }
    ),
    ...make16BattalionDivision(
      'qb-derlon-2',
      "I Corps (d'Erlon)",
      '3rd Division (Marcognet)',
      'france',
      'infantry',
      2185,
      2495,
      N,
      ['1st Bde · 21st Line', '2nd Bde · 46th Line', '3rd Bde · 25th Line', '4th Bde · 45th Line'],
      4200,
      {
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 20 * 60 + 20,
        waypoints: [
          { x: 2185, y: 2285 },
          { x: 2185, y: 2095 },
        ],
      }
    ),
    makeUnit('qb-fr-art-1', 'II Corps Battery W', 'II Corps (Reille)', 'Corps Artillery', 'france', 'artillery', 1945, 1615, N, 260, {
      guns: 6,
      scale: 'division',
      firing: true,
    }),
    makeUnit('qb-fr-art-2', 'II Corps Battery E', 'II Corps (Reille)', 'Corps Artillery', 'france', 'artillery', 2285, 1595, N, 280, {
      guns: 8,
      scale: 'division',
      firing: true,
    }),
    makeUnit('qb-fr-art-jerome', '6th Div Battery', 'II Corps (Reille)', '6th Division (Jérôme)', 'france', 'artillery', 1825, 1795, N + 0.14, 210, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('qb-fr-art-bachelu', '5th Div Horse Battery', 'II Corps (Reille)', '5th Division (Bachelu)', 'france', 'artillery', 2565, 1595, N - 0.14, 210, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('qb-fr-art-pire', '2nd Cav Horse Battery', 'II Corps (Reille)', '2nd Cavalry Div (Piré)', 'france', 'artillery', 2745, 1585, NW + 0.12, 180, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('qb-fr-art-kellermann', 'III Cav Horse Battery', 'III Cavalry Corps (Kellermann)', 'Horse Artillery', 'france', 'artillery', 2215, 2045, N, 190, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('qb-ney-hq', 'Ney HQ', 'Left Wing (Ney)', 'Command Staff', 'france', 'hq', 2135, 1895, N, 220, {
      scale: 'battalion',
    }),

    // ==================== ANGLO-ALLIED ARMY (Orange / Wellington) ====================
    // 2nd Netherlands Division (Perponcher) — holds crossroads & Bois de Bossu at 14:00
    ...make16BattalionDivision(
      'qb-perponcher',
      'I Corps (Orange)',
      '2nd Dutch-Belgian (Perponcher)',
      'allied',
      'infantry',
      1745,
      1385,
      SO - 0.14,
      ['1st Bde · Bylandt A', '1st Bde · Bylandt B', '2nd Bde · Saxe-Weimar', 'Orange-Nassau 28th'],
      7600,
      { firing: true }
    ),
    // Reinforcing Divisions (arrive from north/west along Brussels & Nivelles roads)
    ...make16BattalionDivision(
      'qb-picton',
      'Reserve (Picton)',
      '5th British Div (Picton)',
      'britain',
      'infantry',
      2445,
      895,
      SO + 0.16,
      ['8th Bde · Kempt', '9th Bde · Pack', '4th Hanoverian (Best)', '5th Div Reserve'],
      7200
    ),
    ...make16BattalionDivision(
      'qb-brunswick',
      'Reserve (Brunswick)',
      'Brunswick Corps (Duke)',
      'brunswick',
      'infantry',
      1940,
      1020,
      SO,
      ['Avant-Garde & Guard', '1st Line · Light', '2nd Line · Guard', '3rd Line & Hussars'],
      5400,
      { brigadeTypes: ['infantry', 'infantry', 'infantry', 'light_cavalry'] }
    ),
    ...make16BattalionDivision(
      'qb-alten',
      'I Corps (Orange)',
      '3rd British Div (Alten)',
      'britain',
      'infantry',
      1545,
      785,
      SE - 0.12,
      ['5th Brit Bde (Halkett)', '2nd KGL (Ompteda)', '1st Han (Kielmansegg)', '3rd Div Reserve'],
      6600
    ),
    ...make16BattalionDivision(
      'qb-cooke',
      'I Corps (Orange)',
      '1st British Div (Cooke)',
      'britain',
      'guard',
      1285,
      825,
      SE - 0.25,
      ['1st Gds · 2nd/1st', '1st Gds · 3rd/1st', '2nd Gds · Coldstream', '2nd Gds · 3rd Guards'],
      3900
    ),
    makeUnit('qb-merlen', 'Dutch Light Cav (Merlen)', 'I Corps (Orange)', 'Dutch-Belgian Cavalry', 'allied', 'light_cavalry', 2385, 1145, SO, 1080, {
      scale: 'brigade',
    }),
    makeUnit('qb-al-art-1', 'Bijleveld & Rogers Batts', 'Allied Artillery', 'Crossroads Artillery', 'britain', 'artillery', 2065, 1065, SO, 240, {
      guns: 6,
      scale: 'division',
    }),
    makeUnit('qb-al-art-picton', 'Rettberg Battery', 'Reserve (Picton)', '5th Div Artillery', 'hanover', 'artillery', 2345, 1065, SO + 0.12, 200, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('qb-al-art-alten', 'Lloyd & Cleeves Batts', 'I Corps (Orange)', '3rd Div Artillery', 'britain', 'artillery', 1765, 1065, SO - 0.08, 210, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('qb-well-hq', 'Wellington HQ', 'I Corps (Orange)', 'Allied High Command', 'britain', 'hq', 2035, 865, SO, 240, {
      scale: 'battalion',
    }),
  ];

  const arrows: BattleArrow[] = [
    makeArrow('qb-ar-1', 'france', 'advance', 2075, 1685, 2095, 1545, 2110, 1410, 24, 'Gémioncourt'),
    makeArrow('qb-ar-2', 'france', 'advance', 2415, 1625, 2465, 1485, 2545, 1345, 22, 'Piraumont'),
  ];

  const flags: BattleFlag[] = [
    { id: 'qb-fl-fr', faction: 'france', x: 2115, y: 1855, scale: 1.0, label: 'Left Wing (Ney)', style: 'standard' },
    { id: 'qb-fl-br', faction: 'britain', x: 2045, y: 780, scale: 1.0, label: 'Anglo-Allied', style: 'standard' },
    { id: 'qb-fl-nl', faction: 'allied', x: 1715, y: 1320, scale: 0.86, label: 'Netherlands', style: 'standard' },
    { id: 'qb-fl-bs', faction: 'brunswick', x: 1935, y: 970, scale: 0.84, label: 'Brunswick', style: 'standard' },
    { id: 'qb-fl-gem', faction: 'allied', x: 2118, y: 1388, scale: 0.68, style: 'pennant' },
    { id: 'qb-fl-bossu', faction: 'allied', x: 1495, y: 1185, scale: 0.68, style: 'pennant' },
  ];

  const portraits: BattlePortrait[] = [
    makePresetPortrait('pt-ney', 'ney', 2135, 2145, {
      scale: 0.92,
      name: 'Marshal Ney',
      title: 'Left Wing Commander',
      attachedUnitId: 'qb-ney-hq',
      offsetX: 0,
      offsetY: 250,
    }),
    makePresetPortrait('pt-reille', 'reille', 1895, 1875, {
      scale: 0.74,
      name: 'General Reille',
      title: 'II French Corps',
      attachedUnitId: 'qb-foy-1',
      offsetX: -145,
      offsetY: 135,
    }),
    makePresetPortrait('pt-durutte', 'durutte', 2285, 2385, {
      scale: 0.74,
      name: 'General Durutte',
      title: '4th Division (I Corps)',
      attachedUnitId: 'qb-derlon-1-1',
      offsetX: 165,
      offsetY: 45,
      visible: false,
    }),
    makePresetPortrait('pt-foy', 'foy', 2145, 1855, {
      scale: 0.72,
      name: 'General Foy',
      title: '9th Division',
      attachedUnitId: 'qb-foy-1',
      offsetX: 82,
      offsetY: 112,
    }),
    makePresetPortrait('pt-bachelu', 'bachelu', 2575, 1815, {
      scale: 0.72,
      name: 'Bachelu',
      title: '5th Division',
      attachedUnitId: 'qb-bachelu-1',
      offsetX: 138,
      offsetY: 118,
    }),
    makePresetPortrait('pt-jerome', 'jerome', 1565, 2005, {
      scale: 0.72,
      name: 'Jérôme Bonaparte',
      title: '6th Division',
      attachedUnitId: 'qb-jerome-1',
      offsetX: -155,
      offsetY: 68,
    }),
    makePresetPortrait('pt-pire', 'pire', 2845, 1525, {
      scale: 0.68,
      name: 'Piré',
      title: '2nd Cavalry Div',
      attachedUnitId: 'qb-pire-1',
      offsetX: 165,
      offsetY: 0,
    }),
    makePresetPortrait('pt-kellermann', 'kellermann', 2295, 2125, {
      scale: 0.72,
      name: 'Kellermann',
      title: 'III Cavalry Corps',
      attachedUnitId: 'qb-kellermann-1',
      offsetX: 175,
      offsetY: 62,
    }),
    makePresetPortrait('pt-wellington', 'wellington', 2035, 675, {
      scale: 0.92,
      name: 'Wellington',
      title: 'Allied Commander',
      attachedUnitId: 'qb-well-hq',
      offsetX: 0,
      offsetY: -195,
    }),
    makePresetPortrait('pt-perponcher', 'perponcher', 1585, 1285, {
      scale: 0.72,
      name: 'Perponcher',
      title: '2nd Dutch Div',
      attachedUnitId: 'qb-perponcher-1',
      offsetX: -165,
      offsetY: -98,
    }),
    makePresetPortrait('pt-picton', 'picton', 2605, 815, {
      scale: 0.74,
      name: 'Picton',
      title: '5th Division',
      attachedUnitId: 'qb-picton-1',
      offsetX: 165,
      offsetY: -88,
    }),
    makePresetPortrait('pt-brunswick', 'brunswick', 1805, 925, {
      scale: 0.72,
      name: 'Duke of Brunswick',
      title: 'Brunswick Corps',
      attachedUnitId: 'qb-brunswick-1',
      offsetX: -135,
      offsetY: -98,
    }),
    makePresetPortrait('pt-alten', 'alten', 1425, 685, {
      scale: 0.72,
      name: 'Alten',
      title: '3rd Division',
      attachedUnitId: 'qb-alten-1',
      offsetX: -132,
      offsetY: -102,
    }),
    makePresetPortrait('pt-cooke', 'cooke', 1145, 755, {
      scale: 0.7,
      name: 'Cooke',
      title: '1st Guards Div',
      attachedUnitId: 'qb-cooke-1',
      offsetX: -148,
      offsetY: -78,
    }),
  ];

  return {
    mapPreset: 'quatre_bras',
    title: 'Battle of Quatre Bras',
    subtitle: '16 June 1815',
    units,
    arrows,
    flags,
    portraits,
    labels: [],
    burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.85 }],
    decals: [],
    keyframes: [
      {
        id: 'qb-kf-1',
        timeLabel: '14:00',
        title: 'Opening Dispositions',
        caption: 'Perponcher’s Dutch-Belgian division holds the vital crossroads at Quatre Bras as Ney’s II Corps advances from Frasnes.',
        duration: 5.5,
        units: {},
        arrows,
        burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.85 }],
        portraitVisibility: { 'pt-durutte': false, 'pt-reille': true },
      },
    ],
  };
}

export function createQuatreBrasChronicleScenario(): BattleScene {
  const base = createQuatreBrasScenario();

  const hide = (prefix: string, x: number, y: number, angle = SO): Record<string, UnitKeyframeOverride> =>
    battalionColumns(prefix, x, y, angle, { twoByTwo: true, visible: false });

  const kf1Units: Record<string, UnitKeyframeOverride> = {
    ...battalion4x4('qb-foy', 2075, 1745, N, { firing: false }),
    ...battalion4x4('qb-bachelu', 2480, 1690, N - 0.14, { firing: false }),
    ...battalion4x4('qb-pire', 2745, 1525, NW + 0.14, { isCav: true, firing: false }),
    ...hide('qb-jerome', 1765, 2245, N),
    ...hide('qb-kellermann', 2135, 2320, N),
    ...hide('qb-derlon-1', 2115, 2500, N),
    ...hide('qb-derlon-2', 2185, 2550, N),
    ...brigadeCluster('qb-perponcher', 1, 1495, 1345, SO - 0.25, { firing: true, status: 'engaged' }),
    ...brigadeCluster('qb-perponcher', 5, 1565, 1415, SO - 0.2, { firing: true, status: 'engaged' }),
    ...brigadeCluster('qb-perponcher', 9, 1895, 1385, SO + 0.12, { firing: true, status: 'engaged' }),
    ...brigadeCluster('qb-perponcher', 13, 2115, 1365, SO, { firing: true, status: 'engaged' }),
    'qb-merlen': { x: 2385, y: 1215, angle: SO, visible: true, firing: false },
    ...hide('qb-picton', 2265, 325, SO),
    ...hide('qb-brunswick', 1945, 365, SO),
    ...hide('qb-alten', 1125, 625, SE),
    ...hide('qb-cooke', 885, 685, SE),
    'qb-well-hq': { x: 2045, y: 845, angle: SO, visible: true },
  };

  // Total duration of kfs.slice(0, -1) = 320 seconds (5m 20s real-time pacing at 1x)
  const keyframes: Keyframe[] = [
    {
      id: 'qb-kf-1',
      timeLabel: '14:00',
      title: 'Ney Attacks the Crossroads',
      caption:
        'Marshal Ney finally advances north from Frasnes with Foy, Bachelu, and Piré’s cavalry. Only Perponcher’s Dutch-Belgian division stands between the French and the strategic Quatre Bras crossroads.',
      duration: 24,
      camera: { x: 2090, y: 1360, zoom: 0.45 },
      units: kf1Units,
      arrows: [
        makeArrow('qb-a1', 'france', 'advance', 2085, 1705, 2095, 1560, 2110, 1420, 26, 'Foy & Bachelu', true),
        makeArrow('qb-a2', 'france', 'advance', 2480, 1650, 2560, 1495, 2645, 1335, 24, 'Piraumont', true),
      ],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.9 }],
      portraitVisibility: {
        'pt-picton': false,
        'pt-brunswick': false,
        'pt-alten': false,
        'pt-cooke': false,
        'pt-jerome': false,
        'pt-kellermann': false,
        'pt-durutte': false,
        'pt-reille': true,
      },
      flagFactions: { 'qb-fl-gem': 'allied', 'qb-fl-bossu': 'allied' },
      bursts: [
        { kind: 'cannon', x1: 1945, y1: 1615, x2: 2115, y2: 1385, atT: 0.2 },
        { kind: 'cannon', x1: 2285, y1: 1595, x2: 2115, y2: 1375, atT: 0.55 },
      ],
      decals: [{ kind: 'crater', x: 2115, y: 1395, radius: 24, alpha: 0.78, atT: 0.5 }],
    },
    {
      id: 'qb-kf-2',
      timeLabel: '14:45',
      title: 'Fall of Gémioncourt',
      caption:
        'Foy’s 9th Division drives the Dutch-Belgians out of Gémioncourt in close-range urban fighting while Bachelu sweeps north toward Piraumont. Perponcher’s brigades cling desperately to the southern edge of Bois de Bossu.',
      duration: 24,
      camera: { x: 2150, y: 1380, zoom: 0.54 },
      units: mergeUnitLayers(
        {
          ...battalionWideLine('qb-foy', 2135, 1435, N, { curve: 12, firing: true, status: 'engaged' }),
          ...battalionWideLine('qb-bachelu', 2645, 1345, NW + 0.14, { curve: 12, firing: true }),
          'qb-fr-art-1': { x: 2015, y: 1525, angle: N, firing: true },
          'qb-fr-art-2': { x: 2335, y: 1515, angle: N - 0.08, firing: true },
          'qb-fr-art-bachelu': { x: 2665, y: 1475, angle: NW + 0.12, firing: true },
          'qb-fr-art-pire': { x: 2805, y: 1415, angle: NW + 0.08, firing: true },
          ...battalionStaggered('qb-pire', 2845, 1295, NW, { isCav: true, firing: false }),
          ...brigadeCluster('qb-perponcher', 1, 1465, 1285, SO - 0.18, { firing: true }),
          ...brigadeCluster('qb-perponcher', 5, 1545, 1335, SO - 0.16, { firing: true }),
          ...brigadeCluster('qb-perponcher', 9, 1845, 1245, SO + 0.14, { firing: true }),
          ...brigadeCluster('qb-perponcher', 13, 2065, 1185, SO, { firing: true }),
          // Picton & Brunswick marching in column down the Brussels road!
          ...battalionColumns('qb-picton', 2185, 625, SO + 0.12, { twoByTwo: true, visible: true }),
          ...battalionColumns('qb-brunswick', 1945, 655, SO, { twoByTwo: true, visible: true }),
        },
        applyDamageToDivision('qb-perponcher', 475, 0.72, 68, 62, 'engaged'),
      ),
      arrows: [makeArrow('qb-a3', 'france', 'advance', 2115, 1565, 2115, 1455, 2115, 1345, 26, 'Gémioncourt Taken', true)],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.35 }],
      flagFactions: { 'qb-fl-gem': 'france', 'qb-fl-bossu': 'allied' },
      bursts: [
        { kind: 'volley', x1: 2045, y1: 1395, x2: 2185, y2: 1395, atT: 0.25 },
        { kind: 'bayonet', x1: 2115, y1: 1415, x2: 2115, y2: 1385, atT: 0.45 },
        { kind: 'blood', x1: 2115, y1: 1395, atT: 0.58 },
        { kind: 'canister', x1: 2065, y1: 1065, x2: 2125, y2: 1385, atT: 0.78 },
      ],
      decals: [{ kind: 'blood', x: 2115, y: 1395, radius: 34, alpha: 0.86, angle: -1.5, atT: 0.45 }],
    },
    {
      id: 'qb-kf-3',
      timeLabel: '15:15',
      title: 'Picton & Brunswick Arrive',
      caption:
        'Just as Ney nears the crossroads, Sir Thomas Picton’s 5th British Division and the Duke of Brunswick’s black-uniformed corps march down the Brussels road to reinforce Wellington’s battered line.',
      duration: 24,
      camera: { x: 2090, y: 1120, zoom: 0.48 },
      units: {
        ...battalionArc('qb-picton', 2445, 1085, SO + 0.14, { visible: true, curve: 12 }),
        'qb-al-art-picton': { x: 2345, y: 1145, angle: SO + 0.12, firing: true },
        ...battalion4x4('qb-brunswick', 1885, 1035, SO, { visible: true }),
        'qb-merlen': { x: 2485, y: 1015, angle: SO, visible: true, firing: false },
        ...battalionColumns('qb-jerome', 1645, 1695, N + 0.16, { twoByTwo: true, visible: true }),
        'qb-fr-art-jerome': { x: 1765, y: 1745, angle: N + 0.14, firing: false },
        ...battalionArc('qb-foy', 2135, 1415, N, { curve: 12, firing: true }),
      },
      arrows: [
        makeArrow('qb-a4', 'britain', 'advance', 2125, 815, 2295, 925, 2425, 1065, 26, 'Picton 5th Div', true),
        makeArrow('qb-a5', 'brunswick', 'advance', 1985, 825, 1945, 915, 1895, 1005, 24, 'Brunswick', true),
        makeArrow('qb-a6', 'france', 'advance', 1695, 1955, 1665, 1815, 1635, 1655, 24, 'Jérôme 6th Div', true),
      ],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.3 }],
      portraitVisibility: {
        'pt-picton': true,
        'pt-brunswick': true,
        'pt-jerome': true,
        'pt-alten': false,
        'pt-cooke': false,
        'pt-kellermann': false,
        'pt-durutte': false,
        'pt-reille': true,
      },
    },
    {
      id: 'qb-kf-4',
      timeLabel: '16:00',
      title: 'Jérôme Enters Bois de Bossu',
      caption:
        'Reille commits Jérôme’s huge 6th Division into Bois de Bossu, pushing Dutch-Belgian defenders deeper among the trees while Picton’s Highlanders exchange heavy volleys with Bachelu east of the Charleroi road.',
      duration: 24,
      camera: { x: 1960, y: 1280, zoom: 0.52 },
      units: mergeUnitLayers(
        {
          ...battalionArc('qb-jerome', 1565, 1445, N + 0.22, { visible: true, curve: 14, firing: true, status: 'engaged' }),
          'qb-fr-art-jerome': { x: 1715, y: 1585, angle: N + 0.18, firing: true },
          ...battalionArc('qb-picton', 2465, 1215, SO + 0.14, { visible: true, curve: 12, firing: true, status: 'engaged' }),
          'qb-al-art-picton': { x: 2355, y: 1125, angle: SO + 0.12, firing: true },
          ...battalionArc('qb-bachelu', 2525, 1345, NW + 0.18, { curve: 12, firing: true, status: 'engaged' }),
          'qb-fr-art-bachelu': { x: 2635, y: 1425, angle: NW + 0.16, firing: true },
          ...brigadeCluster('qb-perponcher', 1, 1465, 1185, SO - 0.18, { firing: true }),
          ...brigadeCluster('qb-perponcher', 5, 1555, 1215, SO - 0.16, { firing: true }),
          ...brigadeCluster('qb-perponcher', 9, 1665, 1225, SO + 0.08, { firing: true }),
          ...brigadeCluster('qb-perponcher', 13, 1755, 1195, SO + 0.12, { firing: true }),
          ...battalionArc('qb-brunswick', 1865, 1155, SO, { visible: true, curve: 10, firing: true }),
        },
        applyDamageToDivision('qb-perponcher', 475, 0.52, 54, 48, 'engaged'),
      ),
      arrows: [makeArrow('qb-a-bos', 'france', 'advance', 1625, 1645, 1595, 1515, 1565, 1385, 24, 'Bois de Bossu', true)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.45 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 0.9 },
      ],
      bursts: [
        { kind: 'volley', x1: 1495, y1: 1415, x2: 1625, y2: 1415, atT: 0.22 },
        { kind: 'canister', x1: 2355, y1: 1125, x2: 2495, y2: 1315, atT: 0.45 },
        { kind: 'volley', x1: 2385, y1: 1275, x2: 2565, y2: 1275, atT: 0.62 },
        { kind: 'blood', x1: 2475, y1: 1275, atT: 0.78 },
      ],
      decals: [
        { kind: 'blood', x: 1565, y: 1410, radius: 34, alpha: 0.85, angle: -1.4, atT: 0.38 },
        { kind: 'blood', x: 2475, y: 1275, radius: 36, alpha: 0.88, angle: 1.6, atT: 0.68 },
      ],
    },
    {
      id: 'qb-kf-5',
      timeLabel: '16:25',
      title: 'Death of the Duke of Brunswick',
      caption:
        'Leading his Black Brunswickers against Foy’s advancing skirmishers, Duke Frederick William is struck by a musket ball and killed instantly. Simultaneously, Piré’s lancers surge toward Picton’s squares.',
      duration: 24,
      camera: { x: 2140, y: 1220, zoom: 0.58 },
      units: mergeUnitLayers(
        {
          ...battalionSquares('qb-picton', 2445, 1185, SO + 0.14, { visible: true, spanX: 98, depth: 78, firing: true, status: 'engaged' }),
          ...battalionArc('qb-pire', 2385, 1345, NW + 0.25, { isCav: true, charging: true, firing: false, status: 'engaged' }),
          ...battalionSquares('qb-brunswick', 1865, 1135, SO, { visible: true, spanX: 88, depth: 68, firing: true }),
        },
        applyDamageToDivision('qb-brunswick', 337, 0.72, 62, 58, 'engaged'),
      ),
      arrows: [makeArrow('qb-a7', 'france', 'charge', 2745, 1345, 2565, 1315, 2395, 1265, 24, 'Piré Lancers', true)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.35 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 0.95 },
      ],
      portraitVisibility: {
        'pt-brunswick': false,
        'pt-picton': true,
        'pt-jerome': true,
        'pt-alten': false,
        'pt-cooke': false,
        'pt-kellermann': false,
        'pt-durutte': false,
        'pt-reille': true,
      },
      bursts: [
        { kind: 'charge', x1: 2425, y1: 1265, atT: 0.3 },
        { kind: 'canister', x1: 2345, y1: 1065, x2: 2385, y2: 1325, atT: 0.45 },
        { kind: 'blood', x1: 1865, y1: 1175, atT: 0.6 },
        { kind: 'blood', x1: 2435, y1: 1245, atT: 0.76 },
      ],
      decals: [
        { kind: 'blood', x: 1865, y: 1175, radius: 34, alpha: 0.88, angle: 1.5, atT: 0.5 },
        { kind: 'blood', x: 2435, y: 1245, radius: 36, alpha: 0.88, angle: -2.2, atT: 0.68 },
      ],
    },
    {
      id: 'qb-kf-6',
      timeLabel: '16:50',
      title: 'Piré Harries the Squares',
      caption:
        'Piré’s chasseurs and lancers dart around Picton’s hollow squares and cut up the 42nd Highlanders trying to form—forcing British gunners to unlimber and blast the horsemen at canister range as Alten approaches from Nivelles.',
      duration: 24,
      camera: { x: 2245, y: 1185, zoom: 0.54 },
      units: mergeUnitLayers(
        {
          ...battalionSquares('qb-picton', 2445, 1185, SO + 0.14, { visible: true, spanX: 98, depth: 78, firing: true, status: 'engaged' }),
          ...battalionSquares('qb-brunswick', 1865, 1115, SO, { visible: true, spanX: 88, depth: 68, firing: true }),
          ...battalionStaggered('qb-pire', 2415, 1295, N + 0.25, { isCav: true, charging: true, firing: false, spreadX: 98, depth: 56 }),
          // Alten marches down the Nivelles road in column!
          ...battalionColumns('qb-alten', 1365, 765, SE - 0.18, { twoByTwo: true, visible: true }),
        },
        applyDamageToDivision('qb-picton', 450, 0.82, 76, 72, 'engaged'),
        applyDamageToDivision('qb-pire', 122, 0.76, 68, 62, 'engaged'),
      ),
      arrows: [makeArrow('qb-a7b', 'france', 'charge', 2385, 1345, 2415, 1255, 2465, 1185, 18, 'Lancers', true)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.3 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 0.9 },
      ],
      bursts: [
        { kind: 'charge', x1: 2445, y1: 1235, atT: 0.25 },
        { kind: 'canister', x1: 2345, y1: 1065, x2: 2415, y2: 1265, atT: 0.45 },
        { kind: 'blood', x1: 2445, y1: 1245, atT: 0.62 },
        { kind: 'volley', x1: 2385, y1: 1175, x2: 2515, y2: 1175, atT: 0.78 },
      ],
      decals: [{ kind: 'blood', x: 2445, y: 1245, radius: 38, alpha: 0.9, angle: -1.6, atT: 0.55 }],
    },
    {
      id: 'qb-kf-7',
      timeLabel: '17:05',
      title: 'Kellermann’s Desperate Charge',
      caption:
        'Denied d’Erlon’s I Corps by conflicting orders between Napoleon and Ney, a furious Ney orders Kellermann to hurl his single brigade of cuirassiers alone up the Charleroi road against Wellington’s crossroads!',
      duration: 24,
      camera: { x: 2080, y: 1160, zoom: 0.54 },
      units: {
        // Clear separation between Kellermann (2145, 1255), Brunswick squares (1865, 1055), and Picton squares (2425, 1125)!
        ...battalionArc('qb-kellermann', 2145, 1255, N, { visible: true, isCav: true, curve: 14, charging: true, firing: false, status: 'engaged' }),
        'qb-fr-art-kellermann': { x: 2215, y: 1355, angle: N, firing: true },
        ...battalionSquares('qb-brunswick', 1865, 1055, SO, { visible: true, spanX: 88, depth: 66, firing: true }),
        ...battalionSquares('qb-picton', 2425, 1125, SO + 0.14, { visible: true, spanX: 98, depth: 78, firing: true }),
        ...battalionWideLine('qb-alten', 1665, 925, SE - 0.12, { visible: true, curve: 10 }),
        'qb-al-art-alten': { x: 1745, y: 1015, angle: SE - 0.08, firing: true },
        ...battalionArc('qb-foy', 2135, 1415, N, { curve: 12, firing: false }),
      },
      arrows: [makeArrow('qb-a8', 'france', 'charge', 2125, 1745, 2135, 1485, 2145, 1175, 28, 'Kellermann’s Charge', true)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.25 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 0.85 },
      ],
      portraitVisibility: {
        'pt-brunswick': false,
        'pt-kellermann': true,
        'pt-alten': true,
        'pt-picton': true,
        'pt-jerome': true,
        'pt-cooke': false,
        'pt-durutte': false,
        'pt-reille': true,
      },
      bursts: [
        { kind: 'charge', x1: 2145, y1: 1235, atT: 0.3 },
        { kind: 'canister', x1: 2065, y1: 1065, x2: 2145, y2: 1235, atT: 0.45 },
        { kind: 'volley', x1: 2025, y1: 1085, x2: 2215, y2: 1085, atT: 0.58 },
        { kind: 'blood', x1: 2145, y1: 1235, atT: 0.72 },
      ],
      decals: [{ kind: 'blood', x: 2145, y: 1235, radius: 42, alpha: 0.9, angle: 1.5, atT: 0.62 }],
    },
    {
      id: 'qb-kf-8',
      timeLabel: '18:00',
      title: 'Kellermann Repulsed & Alten Deploys',
      caption:
        'Kellermann’s horse is shot beneath him and the cuirassiers recoil from Allied square fire. Alten’s 3rd Division moves firmly onto the ridge beside the crossroads as Cooke’s Guards march down the Nivelles road.',
      duration: 24,
      camera: { x: 1960, y: 1120, zoom: 0.48 },
      units: mergeUnitLayers(
        {
          ...battalion4x4('qb-kellermann', 2135, 1695, N, { visible: true, isCav: true, charging: false, firing: false }),
          ...battalionArc('qb-alten', 1945, 1135, SO, { visible: true, curve: 12, firing: true }),
          'qb-al-art-alten': { x: 1845, y: 1095, angle: SO - 0.06, firing: true },
          ...battalionArc('qb-picton', 2385, 1145, SO + 0.14, { visible: true, curve: 12, firing: true }),
          // Cooke marches in column down the Nivelles road!
          ...battalionColumns('qb-cooke', 1185, 865, SE - 0.24, { twoByTwo: true, visible: true }),
        },
        applyDamageToDivision('qb-kellermann', 112, 0.52, 46, 38, 'wavering'),
      ),
      arrows: [makeArrow('qb-a9', 'france', 'retreat', 2145, 1165, 2140, 1415, 2135, 1645, 22, undefined, false)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.15 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 0.8 },
      ],
    },
    {
      id: 'qb-kf-9',
      timeLabel: '18:45',
      title: 'Cooke’s Guards Clear Bois de Bossu',
      caption:
        'Arriving from Nivelles, Cooke’s 1st British Foot Guards Division sweeps into the northern rim of Bois de Bossu, steadily pushing Jérôme’s tired battalions back through the shattered timber.',
      duration: 26,
      camera: { x: 1620, y: 1220, zoom: 0.56 },
      units: mergeUnitLayers(
        {
          ...battalionArc('qb-cooke', 1495, 1275, SE - 0.18, { visible: true, curve: 14, firing: true, status: 'engaged' }),
          ...battalionArc('qb-jerome', 1605, 1455, N + 0.22, { visible: true, curve: 12, firing: true }),
          'qb-fr-art-jerome': { x: 1755, y: 1585, angle: N + 0.18, firing: true },
        },
        applyDamageToDivision('qb-jerome', 475, 0.68, 62, 58, 'engaged'),
      ),
      arrows: [makeArrow('qb-a10', 'britain', 'charge', 1245, 865, 1385, 1025, 1525, 1215, 26, 'Guards Clear Bossu', true)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 1.05 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 1.0 },
      ],
      portraitVisibility: {
        'pt-brunswick': false,
        'pt-cooke': true,
        'pt-alten': true,
        'pt-picton': true,
        'pt-jerome': true,
        'pt-kellermann': true,
        'pt-durutte': false,
        'pt-reille': true,
      },
      flagFactions: { 'qb-fl-gem': 'france', 'qb-fl-bossu': 'britain' },
      bursts: [
        { kind: 'volley', x1: 1445, y1: 1285, x2: 1595, y2: 1295, atT: 0.28 },
        { kind: 'bayonet', x1: 1525, y1: 1345, x2: 1565, y2: 1395, atT: 0.5 },
        { kind: 'blood', x1: 1545, y1: 1395, atT: 0.65 },
      ],
      decals: [{ kind: 'blood', x: 1545, y: 1395, radius: 36, alpha: 0.86, angle: 1.4, atT: 0.5 }],
    },
    {
      id: 'qb-kf-10',
      timeLabel: '19:20',
      title: 'Allies Push Past Gémioncourt',
      caption:
        'With Cooke emerging from Bois de Bossu and Alten threatening his center, Wellington steadily presses Ney back down the Charleroi highway as dusk begins to settle.',
      duration: 24,
      camera: { x: 1960, y: 1320, zoom: 0.48 },
      units: {
        ...battalionWideLine('qb-cooke', 1565, 1325, SE - 0.14, { curve: 10, firing: true }),
        ...battalionWideLine('qb-alten', 1965, 1295, SO, { curve: 10, firing: true }),
        'qb-al-art-alten': { x: 1865, y: 1185, angle: SO, firing: true },
        ...battalionWideLine('qb-picton', 2425, 1295, SO + 0.12, { curve: 10, firing: true }),
        'qb-al-art-picton': { x: 2335, y: 1195, angle: SO + 0.1, firing: true },
        ...battalionWideLine('qb-foy', 2105, 1485, N, { firing: true }),
        ...battalionWideLine('qb-bachelu', 2485, 1485, N - 0.1, { firing: true }),
        'qb-fr-art-bachelu': { x: 2595, y: 1545, angle: N - 0.1, firing: true },
      },
      arrows: [makeArrow('qb-a10b', 'britain', 'advance', 1965, 1145, 2005, 1255, 2045, 1355, 24, 'Counterattack', true)],
      burnSites: [
        { id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.95 },
        { id: 'qb-bn-bossu', x: 1585, y: 1365, intensity: 0.85 },
      ],
      bursts: [
        { kind: 'volley', x1: 2025, y1: 1315, x2: 2165, y2: 1315, atT: 0.35 },
        { kind: 'blood', x1: 2095, y1: 1455, atT: 0.58 },
      ],
      decals: [{ kind: 'blood', x: 2095, y: 1455, radius: 32, alpha: 0.84, angle: 1.5, atT: 0.52 }],
    },
    {
      id: 'qb-kf-11',
      timeLabel: '20:00',
      title: 'Wellington Reclaims Gémioncourt',
      caption:
        'Now outnumbering Ney—with d’Erlon’s I Corps diverted toward Ligny and never arriving—Wellington reclaims Gémioncourt as Ney’s exhausted II Corps falls back toward Frasnes.',
      duration: 28,
      camera: { x: 2080, y: 1520, zoom: 0.42 },
      units: {
        ...battalionWideLine('qb-cooke', 1625, 1365, SE - 0.14, { curve: 10, firing: false }),
        ...battalionWideLine('qb-alten', 1965, 1285, SO, { curve: 10, firing: false }),
        ...battalionWideLine('qb-picton', 2425, 1285, SO + 0.12, { curve: 10, firing: false }),
        ...battalion4x4('qb-perponcher', 1745, 1185, SO, { firing: false }),
        ...battalion4x4('qb-brunswick', 1865, 1085, SO, { firing: false }),
        'qb-al-art-alten': { x: 1865, y: 1215, angle: SO, firing: false },
        'qb-al-art-picton': { x: 2335, y: 1215, angle: SO + 0.1, firing: false },
        ...battalion4x4('qb-foy', 2095, 1685, N, { firing: false }),
        ...battalion4x4('qb-bachelu', 2485, 1645, N - 0.1, { firing: false }),
        'qb-fr-art-1': { x: 1965, y: 1625, angle: N, firing: false },
        'qb-fr-art-2': { x: 2315, y: 1605, angle: N, firing: false },
        'qb-fr-art-bachelu': { x: 2595, y: 1635, angle: N - 0.1, firing: false },
        'qb-fr-art-pire': { x: 2745, y: 1625, angle: N - 0.1, firing: false },
        'qb-fr-art-kellermann': { x: 2215, y: 1745, angle: N, firing: false },
        ...battalion4x4('qb-jerome', 1765, 1795, N + 0.15, { firing: false }),
        'qb-fr-art-jerome': { x: 1865, y: 1785, angle: N + 0.12, firing: false },
        ...hide('qb-derlon-1', 2115, 2500, N),
        ...hide('qb-derlon-2', 2185, 2550, N),
      },
      portraitVisibility: {
        'pt-brunswick': false,
        'pt-cooke': true,
        'pt-alten': true,
        'pt-picton': true,
        'pt-jerome': true,
        'pt-kellermann': true,
        'pt-durutte': false,
        'pt-reille': true,
      },
      arrows: [
        makeArrow('qb-a11', 'britain', 'advance', 1965, 1145, 2025, 1265, 2065, 1365, 26, 'Crossroads Secured', true),
        makeArrow('qb-a12', 'france', 'retreat', 2115, 1465, 2115, 1595, 2115, 1725, 20, undefined, false),
      ],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.9 }],
      flagFactions: { 'qb-fl-gem': 'britain', 'qb-fl-bossu': 'britain' },
    },
    {
      id: 'qb-kf-12',
      timeLabel: '20:30',
      title: 'Ney Falls Back to Frasnes',
      caption:
        'Reille’s divisions disengage cleanly down the Charleroi highway without support from d’Erlon, who remained drawn toward the sound of Napoleon’s guns at Ligny.',
      duration: 24,
      camera: { x: 2080, y: 1680, zoom: 0.42 },
      units: {
        ...battalion4x4('qb-foy', 2105, 1785, N, { firing: false }),
        ...battalion4x4('qb-bachelu', 2495, 1745, N, { firing: false }),
        ...battalion4x4('qb-jerome', 1765, 1855, N, { firing: false }),
        ...battalion4x4('qb-kellermann', 2165, 1945, N, { isCav: true, firing: false }),
        ...hide('qb-derlon-1', 2115, 2500, N),
        ...hide('qb-derlon-2', 2185, 2550, N),
      },
      arrows: [makeArrow('qb-a-der2', 'france', 'retreat', 2115, 1685, 2115, 1785, 2115, 1885, 22, 'Frasnes', false)],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.8 }],
    },
    {
      id: 'qb-kf-13',
      timeLabel: '20:48',
      title: 'Campfires Along the Ridge',
      caption:
        'Both armies settle onto the ground they held before noon—Ney below Frasnes, Wellington holding firm across the Brussels highway.',
      duration: 26,
      camera: { x: 2060, y: 1500, zoom: 0.4 },
      units: {
        ...battalion4x4('qb-foy', 2105, 1825, N, { firing: false }),
        ...battalion4x4('qb-bachelu', 2495, 1785, N, { firing: false }),
        ...battalion4x4('qb-jerome', 1765, 1885, N, { firing: false }),
        ...hide('qb-derlon-1', 2115, 2500, N),
        ...hide('qb-derlon-2', 2185, 2550, N),
      },
      arrows: [],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.78 }],
    },
    {
      id: 'qb-kf-14',
      timeLabel: '21:00',
      title: 'Dusk at Quatre Bras',
      caption:
        'A bloody tactical draw: Wellington holds the Brussels highway and denies Ney any chance of swinging east against Blücher’s flank, though Napoleon’s victory at Ligny forces the Allies to fall back north to Waterloo the next morning.',
      duration: 24,
      camera: { x: 2040, y: 1460, zoom: 0.4 },
      units: {
        ...battalion4x4('qb-foy', 2105, 1825, N, { firing: false }),
        ...battalion4x4('qb-bachelu', 2495, 1785, N, { firing: false }),
        ...battalion4x4('qb-jerome', 1765, 1885, N, { firing: false }),
        ...hide('qb-derlon-1', 2115, 2500, N),
        ...hide('qb-derlon-2', 2185, 2550, N),
      },
      arrows: [],
      burnSites: [{ id: 'qb-bn-gem', x: 2115, y: 1412, intensity: 0.75 }],
    },
  ];

  return {
    ...base,
    title: 'Battle of Quatre Bras',
    subtitle: 'Chronicle · 16 June 1815',
    units: base.units.map((u) => (kf1Units[u.id] ? { ...u, ...kf1Units[u.id] } : u)),
    arrows: keyframes[0].arrows ?? [],
    burnSites: keyframes[0].burnSites ?? [],
    keyframes: sanitizeChronicleKeyframes(base.units, keyframes),
    portraits: base.portraits.map((p) =>
      keyframes[0].portraitVisibility?.[p.id] === false ? { ...p, visible: false, fadeOpacity: 0 } : p
    ),
  };
}
