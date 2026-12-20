import type {
  BattleArrow,
  BattleFlag,
  BattlePortrait,
  BattleScene,
  BattleUnit,
  BurnSite,
  Keyframe,
  MapPresetId,
} from '../types/battle';
import { PORTRAIT_PRESETS } from './factions';

const N = -Math.PI / 2;
const S = Math.PI / 2;
const W = Math.PI;
const NW = -Math.PI * 0.72;
const NE = -Math.PI * 0.28;
const SW = Math.PI * 0.72;

function unit(
  id: string,
  name: string,
  corps: string,
  faction: BattleUnit['faction'],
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
    faction,
    type,
    formation: 'line',
    scale: 'division',
    x,
    y,
    angle,
    strength,
    maxStrength: strength,
    morale: 92,
    status: 'steady',
    visible: true,
    firing: false,
    ...opts,
  };
}

function arrow(
  id: string,
  faction: BattleArrow['faction'],
  style: BattleArrow['style'],
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  width = 16,
  label?: string
): BattleArrow {
  return { id, faction, style, x1, y1, cx, cy, x2, y2, width, label, opacity: 0.78, progress: 1 };
}

function presetPortrait(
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
    ...opts,
  };
}

export function createWaterlooScenario(): BattleScene {
  const units: BattleUnit[] = [
    // ==================== FRENCH EMPIRE (L'Armée du Nord) ====================
    // II Corps — Reille (Left Wing, opposite Hougoumont)
    unit('fr-bachelu', 'Bachelu', 'II Corps (Reille)', 'france', 'infantry', 1005, 955, N, 4100),
    unit('fr-foy', 'Foy', 'II Corps (Reille)', 'france', 'infantry', 875, 960, N, 4800),
    unit('fr-jerome', 'Jérôme', 'II Corps (Reille)', 'france', 'infantry', 725, 925, N, 7600, {
      formation: 'column',
      firing: true,
    }),
    unit('fr-pire', 'Piré', 'II Corps (Reille)', 'france', 'cavalry', 555, 955, N, 1900, { scale: 'brigade' }),
    unit('fr-art-reille', 'II Corps Guns', 'II Corps (Reille)', 'france', 'artillery', 845, 898, N, 320, {
      guns: 6,
      scale: 'division',
      firing: true,
    }),

    // I Corps — d'Erlon (Right Wing, facing La Haye Sainte & Papelotte)
    unit('fr-allix', 'Quiot', "I Corps (d'Erlon)", 'france', 'infantry', 1245, 995, N, 4100),
    unit('fr-donzelot', 'Donzelot', "I Corps (d'Erlon)", 'france', 'infantry', 1365, 998, N, 5100),
    unit('fr-marcognet', 'Marcognet', "I Corps (d'Erlon)", 'france', 'infantry', 1485, 1002, N, 4200),
    unit('fr-durutte', 'Durutte', "I Corps (d'Erlon)", 'france', 'infantry', 1605, 1004, N, 3900),
    unit('fr-jacquinot', 'Jacquinot', "I Corps (d'Erlon)", 'france', 'cavalry', 1735, 980, N, 1500, { scale: 'brigade' }),

    // The Grand Battery (80 guns along La Belle Alliance spur)
    unit('fr-gb-1', 'Grand Battery W', 'Artillery Reserve', 'france', 'artillery', 1265, 912, N, 480, {
      guns: 8,
      scale: 'division',
    }),
    unit('fr-gb-2', 'Grand Battery C', 'Artillery Reserve', 'france', 'artillery', 1395, 916, N, 540, {
      guns: 8,
      scale: 'division',
    }),
    unit('fr-gb-3', 'Grand Battery E', 'Artillery Reserve', 'france', 'artillery', 1520, 922, N, 480, {
      guns: 8,
      scale: 'division',
    }),

    // VI Corps — Lobau (Center Reserve)
    unit('fr-simmer', 'Simmer', 'VI Corps (Lobau)', 'france', 'infantry', 1055, 1105, N, 3900),
    unit('fr-jeannin', 'Jeannin', 'VI Corps (Lobau)', 'france', 'infantry', 960, 1110, N, 3100),
    unit('fr-domon', 'Domon & Subervie', 'VI Corps (Lobau)', 'france', 'cavalry', 1285, 1100, N, 2300, { scale: 'brigade' }),

    // III & IV Reserve Cavalry Corps (Kellermann & Milhaud)
    unit('fr-kellermann', 'Kellermann', 'III Cavalry Corps', 'france', 'cavalry', 840, 1075, N, 3400),
    unit('fr-milhaud', 'Milhaud', 'IV Cavalry Corps', 'france', 'cavalry', 1465, 1100, N, 2900),

    // Imperial Guard
    unit('fr-young-guard', 'Young Guard', 'Imperial Guard', 'france', 'guard', 1185, 1190, N, 4200),
    unit('fr-mid-guard', 'Middle Guard', 'Imperial Guard', 'france', 'guard', 1095, 1245, N, 4100),
    unit('fr-old-guard', 'Old Guard', 'Imperial Guard', 'france', 'guard', 1275, 1245, N, 4800),
    unit('fr-guard-cav', 'Guard Cavalry', 'Imperial Guard', 'france', 'cavalry', 1395, 1188, N, 3600),
    unit('fr-guard-art', 'Guard Artillery', 'Imperial Guard', 'france', 'artillery', 1185, 1295, N, 400, {
      guns: 6,
      scale: 'brigade',
    }),
    unit('fr-napoleon-hq', 'Imperial HQ', 'Imperial Guard', 'france', 'hq', 1190, 1115, N, 300, { scale: 'battalion' }),

    // ==================== ANGLO-ALLIED ARMY (Wellington) ====================
    // Forward Strongpoint Garrisons
    unit('br-hougoumont', 'Coldstream Gds', 'I Corps (Orange)', 'britain', 'guard', 705, 768, S, 1800, {
      scale: 'battalion',
      firing: true,
    }),
    unit('br-lhs', '2nd KGL Light', 'I Corps (Orange)', 'hanover', 'skirmisher', 1110, 682, S, 420, {
      scale: 'battalion',
    }),
    unit('al-papelotte', 'Saxe-Weimar', 'Reserve (Picton)', 'allied', 'infantry', 1625, 706, S, 3200, {
      scale: 'brigade',
    }),

    // II Corps — Lord Hill (Right Wing, West)
    unit('al-chasse', 'Chassé', 'II Corps (Hill)', 'allied', 'infantry', 395, 595, S, 6400),
    unit('br-mitchell', 'Mitchell', 'II Corps (Hill)', 'britain', 'infantry', 565, 590, S, 1800, { scale: 'brigade' }),
    unit('br-clinton', 'Clinton', 'II Corps (Hill)', 'britain', 'infantry', 695, 495, S, 6200),

    // I Corps — Prince of Orange (Right-Center)
    unit('br-cooke', 'Cooke (Guards)', 'I Corps (Orange)', 'britain', 'guard', 825, 560, S, 3800),
    unit('br-alten', 'Alten', 'I Corps (Orange)', 'britain', 'infantry', 990, 562, S, 6500),
    unit('al-bylandt', 'Bylandt', 'I Corps (Orange)', 'allied', 'infantry', 1245, 588, S, 3200, { scale: 'brigade' }),

    // Reserve — Picton, Brunswick, Hanover, Kruse (Left-Center)
    unit('br-kempt', 'Kempt (5th Div)', 'Reserve (Picton)', 'britain', 'infantry', 1235, 512, S, 2600, { scale: 'brigade' }),
    unit('br-pack', 'Pack (5th Div)', 'Reserve (Picton)', 'britain', 'infantry', 1365, 522, S, 2300, { scale: 'brigade' }),
    unit('br-best', 'Best (Hanover)', 'Reserve (Picton)', 'hanover', 'infantry', 1485, 534, S, 2500, { scale: 'brigade' }),
    unit('br-lambert', 'Lambert', 'Reserve (Picton)', 'britain', 'infantry', 1115, 368, S, 2300, { scale: 'brigade' }),
    unit('al-brunswick', 'Brunswick', 'Reserve (Picton)', 'brunswick', 'infantry', 965, 415, S, 5400),
    unit('al-kruse', 'Kruse (Nassau)', 'Reserve (Picton)', 'allied', 'infantry', 1055, 445, S, 2900, { scale: 'brigade' }),

    // Allied Artillery along Mont-Saint-Jean ridge
    unit('br-art-1', 'Guards Battery', 'Royal Artillery', 'britain', 'artillery', 845, 598, S, 220, {
      guns: 5,
      scale: 'brigade',
    }),
    unit('br-art-2', 'Mercer & Lloyd', 'Royal Artillery', 'britain', 'artillery', 1015, 598, S, 260, {
      guns: 6,
      scale: 'brigade',
    }),
    unit('br-art-3', 'Rogers & Rettberg', 'Royal Artillery', 'britain', 'artillery', 1320, 560, S, 240, {
      guns: 5,
      scale: 'brigade',
    }),

    // Allied Cavalry — Lord Uxbridge
    unit('br-household', 'Household Bde', 'Cavalry (Uxbridge)', 'britain', 'cavalry', 1025, 492, S, 1200, { scale: 'brigade' }),
    unit('br-union', 'Union Brigade', 'Cavalry (Uxbridge)', 'britain', 'cavalry', 1295, 438, S, 1200, { scale: 'brigade' }),
    unit('br-dornberg', 'Grant & Dörnberg', 'Cavalry (Uxbridge)', 'hanover', 'cavalry', 810, 440, S, 2200, { scale: 'brigade' }),
    unit('br-vandeleur', 'Vandeleur', 'Cavalry (Uxbridge)', 'britain', 'cavalry', 1605, 520, S, 1200, { scale: 'brigade' }),
    unit('br-vivian', 'Vivian', 'Cavalry (Uxbridge)', 'britain', 'cavalry', 1735, 535, S, 1300, { scale: 'brigade' }),
    unit('br-wellington-hq', 'Wellington HQ', 'I Corps (Orange)', 'britain', 'hq', 1090, 498, S, 260, { scale: 'battalion' }),

    // ==================== PRUSSIAN ARMY (Blücher — arrives east) ====================
    unit('pr-losthin', 'Losthin (15th)', 'IV Corps (Bülow)', 'prussia', 'infantry', 2225, 845, W, 7200, {
      formation: 'column',
      visible: false,
    }),
    unit('pr-hiller', 'Hiller (16th)', 'IV Corps (Bülow)', 'prussia', 'infantry', 2265, 965, W, 6800, {
      formation: 'column',
      visible: false,
    }),
    unit('pr-ryssel', 'Ryssel (14th)', 'IV Corps (Bülow)', 'prussia', 'infantry', 2285, 1085, W, 6900, {
      formation: 'column',
      visible: false,
    }),
    unit('pr-cav-bulow', 'Prince William', 'IV Corps (Bülow)', 'prussia', 'cavalry', 2165, 905, W, 3100, {
      scale: 'brigade',
      visible: false,
    }),
    unit('pr-art-bulow', 'IV Corps Guns', 'IV Corps (Bülow)', 'prussia', 'artillery', 2125, 1010, W, 360, {
      guns: 6,
      scale: 'division',
      visible: false,
    }),
    unit('pr-zieten', 'Zieten Advance', 'I Corps (Zieten)', 'prussia', 'infantry', 2245, 545, W, 8500, {
      formation: 'column',
      visible: false,
    }),
    unit('br-hanover-flag-aux', 'Kielmansegg', 'I Corps (Orange)', 'hanover', 'infantry', 905, 562, S, 2400, { scale: 'brigade' }),
    unit('pr-blucher-hq', 'Blücher HQ', 'IV Corps (Bülow)', 'prussia', 'hq', 2180, 965, W, 240, {
      scale: 'battalion',
      visible: false,
    }),
  ];

  const initialArrows: BattleArrow[] = [
    arrow('ar-init-1', 'france', 'advance', 725, 908, 720, 860, 712, 804, 15, 'Hougoumont'),
    arrow('ar-init-2', 'france', 'bombardment', 1395, 902, 1345, 740, 1290, 595, 10),
  ];

  // Epic History TV banner flags with crisp top label plates
  const flags: BattleFlag[] = [
    { id: 'fl-fr-2nd', faction: 'france', x: 755, y: 970, scale: 0.9, label: 'II Corps', style: 'standard' },
    { id: 'fl-fr-1st', faction: 'france', x: 1410, y: 1005, scale: 0.9, label: 'I Corps', style: 'standard' },
    { id: 'fl-fr-guard', faction: 'france', x: 1212, y: 1230, scale: 1.0, label: 'Imperial Guard', style: 'standard' },
    { id: 'fl-br-main', faction: 'britain', x: 1052, y: 382, scale: 1.0, label: 'Anglo-Allied', style: 'standard' },
    { id: 'fl-nl-main', faction: 'allied', x: 405, y: 552, scale: 0.85, label: 'Netherlands', style: 'standard' },
    { id: 'fl-han-main', faction: 'hanover', x: 1495, y: 492, scale: 0.82, label: 'Hanover', style: 'standard' },
    { id: 'fl-bruns-main', faction: 'brunswick', x: 965, y: 374, scale: 0.82, label: 'Brunswick', style: 'standard' },
    { id: 'fl-pr-main', faction: 'prussia', x: 2295, y: 745, scale: 0.98, label: 'Prussia', style: 'standard' },
    { id: 'fl-houg', faction: 'britain', x: 748, y: 746, scale: 0.65, style: 'pennant' },
    { id: 'fl-lhs', faction: 'hanover', x: 1130, y: 668, scale: 0.65, style: 'pennant' },
    { id: 'fl-pap', faction: 'allied', x: 1612, y: 694, scale: 0.6, style: 'pennant' },
    { id: 'fl-plan', faction: 'france', x: 1672, y: 1126, scale: 0.65, style: 'pennant' },
  ];

  // Epic History TV historical oil portraits positioned directly above divisions & corps
  const portraits: BattlePortrait[] = [
    // Supreme Commanders
    presetPortrait('pt-napoleon', 'napoleon', 1175, 1338, {
      scale: 0.92,
      name: 'Napoleon',
      title: 'Emperor of the French',
      anchorX: 1190,
      anchorY: 1145,
    }),
    presetPortrait('pt-wellington', 'wellington', 1088, 295, {
      scale: 0.92,
      name: 'Wellington',
      title: 'Allied Commander',
      anchorX: 1090,
      anchorY: 468,
    }),
    // French Division / Corps Commanders above divisions
    presetPortrait('pt-reille', 'reille', 845, 868, {
      scale: 0.72,
      name: 'Reille',
      title: 'II French Corps',
    }),
    presetPortrait('pt-derlon', 'derlon', 1425, 882, {
      scale: 0.72,
      name: "d'Erlon",
      title: 'I French Corps',
    }),
    presetPortrait('pt-kellermann', 'kellermann', 840, 1005, {
      scale: 0.68,
      name: 'Kellermann',
      title: 'III Cavalry Corps',
    }),
    presetPortrait('pt-ney', 'ney', 1355, 1145, {
      scale: 0.78,
      name: 'Ney',
      title: 'Center Wing',
    }),
    // Allied Division / Corps Commanders above divisions
    presetPortrait('pt-hill', 'hill', 555, 475, {
      scale: 0.72,
      name: 'Lord Hill',
      title: 'II Allied Corps',
    }),
    presetPortrait('pt-orange', 'orange', 905, 462, {
      scale: 0.72,
      name: 'Prince of Orange',
      title: 'I Allied Corps',
    }),
    presetPortrait('pt-picton', 'picton', 1315, 426, {
      scale: 0.72,
      name: 'Picton',
      title: '5th Division',
    }),
    presetPortrait('pt-uxbridge', 'uxbridge', 1495, 360, {
      scale: 0.74,
      name: 'Uxbridge',
      title: 'Allied Cavalry',
    }),
    // Prussian Commanders above arriving divisions
    presetPortrait('pt-blucher', 'blucher', 2175, 1215, {
      scale: 0.88,
      name: 'Blücher',
      title: 'Prussian Army',
      anchorX: 2150,
      anchorY: 1020,
      visible: false,
    }),
    presetPortrait('pt-bulow', 'bulow', 2135, 760, {
      scale: 0.72,
      name: 'Bülow',
      title: 'IV Prussian Corps',
      visible: false,
    }),
    presetPortrait('pt-zieten', 'zieten', 2205, 445, {
      scale: 0.72,
      name: 'Zieten',
      title: 'I Prussian Corps',
      visible: false,
    }),
  ];

  const burnSites: BurnSite[] = [
    { id: 'bn-houg', x: 698, y: 762, intensity: 0.85 },
  ];

  // ==================== 7 HISTORICAL WATERLOO KEYFRAMES ====================
  const keyframes: Keyframe[] = [
    {
      id: 'kf-1',
      timeLabel: '11:30',
      title: 'Assault on Hougoumont',
      caption:
        'After rain delays the morning deployment, Jérôme Bonaparte’s division opens the battle against the walled Château d’Hougoumont.',
      duration: 5.5,
      units: {
        'fr-jerome': { x: 725, y: 925, angle: N, formation: 'column', firing: true },
        'br-hougoumont': { x: 705, y: 768, angle: S, firing: true },
        'fr-art-reille': { firing: true },
        'fr-gb-1': { firing: false },
        'fr-gb-2': { firing: false },
        'fr-gb-3': { firing: false },
        'pr-losthin': { visible: false },
        'pr-hiller': { visible: false },
        'pr-ryssel': { visible: false },
        'pr-cav-bulow': { visible: false },
        'pr-art-bulow': { visible: false },
        'pr-zieten': { visible: false },
        'pr-blucher-hq': { visible: false },
      },
      arrows: initialArrows,
      burnSites: [{ id: 'bn-houg', x: 698, y: 762, intensity: 0.8 }],
      portraitVisibility: { 'pt-blucher': false, 'pt-bulow': false, 'pt-zieten': false },
      flagFactions: { 'fl-lhs': 'hanover', 'fl-plan': 'france', 'fl-houg': 'britain' },
      bursts: [
        { kind: 'cannon', x1: 845, y1: 898, x2: 710, y2: 770 },
        { kind: 'volley', x1: 690, y1: 825, x2: 750, y2: 825 },
      ],
    },
    {
      id: 'kf-2',
      timeLabel: '12:00',
      title: 'The Grand Battery Opens Fire',
      caption:
        'Eighty French guns thunder from La Belle Alliance ridge, pounding Wellington’s center while soggy mud absorbs many bouncing roundshot.',
      duration: 5.5,
      units: {
        'fr-jerome': { x: 716, y: 845, angle: N, formation: 'column', firing: true, strength: 6900 },
        'fr-foy': { x: 855, y: 905, angle: N, firing: false },
        'fr-gb-1': { x: 1265, y: 892, firing: true },
        'fr-gb-2': { x: 1395, y: 896, firing: true },
        'fr-gb-3': { x: 1520, y: 902, firing: true },
        'fr-allix': { x: 1235, y: 960, formation: 'column' },
        'fr-donzelot': { x: 1355, y: 962, formation: 'column' },
        'fr-marcognet': { x: 1475, y: 966, formation: 'column' },
        'fr-durutte': { x: 1595, y: 968, formation: 'column' },
        'al-bylandt': { x: 1255, y: 582, strength: 2700, status: 'engaged' },
        'br-art-3': { firing: true },
        'br-art-2': { firing: true },
      },
      arrows: [
        arrow('ar-gb-1', 'france', 'bombardment', 1265, 878, 1230, 725, 1210, 560, 12, '80 Guns'),
        arrow('ar-gb-2', 'france', 'bombardment', 1395, 882, 1375, 720, 1355, 550, 12),
        arrow('ar-gb-3', 'france', 'bombardment', 1520, 888, 1505, 730, 1485, 560, 12),
        arrow('ar-h-2', 'france', 'advance', 725, 915, 695, 855, 704, 796, 15),
      ],
      burnSites: [
        { id: 'bn-houg', x: 698, y: 762, intensity: 1.05 },
        { id: 'bn-houg-2', x: 718, y: 780, intensity: 0.7 },
      ],
      portraitVisibility: { 'pt-blucher': false, 'pt-bulow': false, 'pt-zieten': false },
      bursts: [
        { kind: 'cannon', x1: 1265, y1: 892, x2: 1245, y2: 588 },
        { kind: 'cannon', x1: 1395, y1: 896, x2: 1365, y2: 530 },
        { kind: 'cannon', x1: 1520, y1: 902, x2: 1485, y2: 540 },
      ],
    },
    {
      id: 'kf-3',
      timeLabel: '13:30',
      title: "d'Erlon's Great Infantry Assault",
      caption:
        'Eighteen thousand men of d’Erlon’s I Corps march across the churned valley in massive columns, driving on La Haye Sainte and Picton’s ridge.',
      duration: 6.0,
      units: {
        'fr-allix': { x: 1185, y: 690, angle: N, formation: 'column', firing: true, status: 'engaged', strength: 3600 },
        'fr-donzelot': { x: 1305, y: 625, angle: N, formation: 'column', firing: true, status: 'engaged', strength: 4500 },
        'fr-marcognet': { x: 1435, y: 635, angle: N, formation: 'column', firing: true, status: 'engaged', strength: 3800 },
        'fr-durutte': { x: 1565, y: 695, angle: N, formation: 'column', firing: true, status: 'engaged', strength: 3500 },
        'fr-gb-1': { firing: false },
        'fr-gb-2': { firing: false },
        'fr-gb-3': { firing: false },
        'al-bylandt': { x: 1265, y: 470, status: 'wavering', strength: 2100 },
        'br-kempt': { x: 1245, y: 548, firing: true, status: 'engaged' },
        'br-pack': { x: 1375, y: 556, firing: true, status: 'engaged' },
        'br-best': { x: 1495, y: 568, firing: true, status: 'engaged' },
        'br-lhs': { firing: true, status: 'engaged', strength: 340 },
        'al-papelotte': { firing: true, status: 'engaged' },
        'fr-foy': { x: 805, y: 845, angle: NW, firing: true },
        'pr-losthin': { x: 2295, y: 810, visible: true },
      },
      arrows: [
        arrow('ar-de-1', 'france', 'advance', 1235, 935, 1215, 815, 1185, 705, 18, "d'Erlon I Corps"),
        arrow('ar-de-2', 'france', 'advance', 1355, 938, 1332, 780, 1308, 638, 18),
        arrow('ar-de-3', 'france', 'advance', 1475, 942, 1455, 785, 1435, 648, 18),
        arrow('ar-de-4', 'france', 'advance', 1595, 945, 1582, 815, 1568, 708, 16),
      ],
      burnSites: [
        { id: 'bn-houg', x: 698, y: 762, intensity: 1.2 },
        { id: 'bn-houg-2', x: 718, y: 780, intensity: 0.9 },
      ],
      portraitVisibility: { 'pt-blucher': false, 'pt-bulow': false, 'pt-zieten': false },
      bursts: [
        { kind: 'volley', x1: 1210, y1: 565, x2: 1410, y2: 575 },
        { kind: 'volley', x1: 1270, y1: 625, x2: 1465, y2: 635 },
      ],
    },
    {
      id: 'kf-4',
      timeLabel: '14:00',
      title: 'Charge of the Heavy Cavalry',
      caption:
        'As Picton falls repulsing the columns, Uxbridge unleashes the Household and Union Brigades—driving d’Erlon’s infantry back before overrunning the Grand Battery.',
      duration: 6.0,
      units: {
        'br-household': { x: 1125, y: 785, angle: S, status: 'engaged', strength: 900 },
        'br-union': { x: 1365, y: 815, angle: S, status: 'engaged', strength: 780 },
        'fr-allix': { x: 1215, y: 835, angle: N, status: 'wavering', strength: 2500, firing: false },
        'fr-donzelot': { x: 1345, y: 805, angle: N, status: 'wavering', strength: 2800, firing: false },
        'fr-marcognet': { x: 1465, y: 795, angle: N, status: 'wavering', strength: 2600, firing: false },
        'fr-jacquinot': { x: 1555, y: 835, angle: NW, status: 'engaged' },
        'fr-milhaud': { x: 1395, y: 985, angle: N },
        'fr-domon': { x: 1585, y: 1035, angle: NE },
        'fr-simmer': { x: 1365, y: 1085, angle: NE },
        'br-kempt': { firing: false, strength: 1950 },
        'br-pack': { firing: false, strength: 1700 },
        'pr-losthin': { x: 2155, y: 855, visible: true },
        'pr-cav-bulow': { x: 2075, y: 905, visible: true },
      },
      arrows: [
        arrow('ar-hh', 'britain', 'charge', 1035, 505, 1085, 650, 1128, 775, 18, 'Household Bde'),
        arrow('ar-un', 'britain', 'charge', 1295, 455, 1335, 645, 1372, 835, 19, 'Union Bde'),
        arrow('ar-ja', 'france', 'charge', 1715, 960, 1635, 895, 1485, 835, 14),
        arrow('ar-ret', 'france', 'retreat', 1315, 645, 1338, 745, 1352, 825, 12),
      ],
      burnSites: [
        { id: 'bn-houg', x: 698, y: 762, intensity: 1.3 },
        { id: 'bn-houg-2', x: 718, y: 780, intensity: 1.0 },
      ],
      portraitVisibility: { 'pt-blucher': true, 'pt-bulow': false, 'pt-zieten': false },
      bursts: [
        { kind: 'cannon', x1: 1395, y1: 896, x2: 1365, y2: 790 },
      ],
    },
    {
      id: 'kf-5',
      timeLabel: '16:00',
      title: 'Ney’s Massed Cavalry Charges',
      caption:
        'Mistaking Wellington’s rearward shift for a retreat, Marshal Ney hurls thousands of cuirassiers and Guard cavalry between Hougoumont and La Haye Sainte. Allied battalions form solid squares.',
      duration: 6.5,
      units: {
        'br-cooke': { x: 830, y: 518, formation: 'square', firing: true, status: 'engaged', strength: 3100 },
        'br-alten': { x: 965, y: 525, formation: 'square', firing: true, status: 'engaged', strength: 5200 },
        'br-clinton': { x: 715, y: 495, formation: 'square', firing: true, status: 'engaged', strength: 5400 },
        'al-brunswick': { x: 905, y: 448, formation: 'square', firing: true, status: 'engaged', strength: 4500 },
        'al-kruse': { x: 1055, y: 498, formation: 'square', firing: true, status: 'engaged', strength: 2500 },
        'br-household': { x: 1015, y: 418, strength: 620, status: 'steady' },
        'br-union': { x: 1290, y: 405, strength: 540, status: 'steady' },
        'br-lambert': { x: 1215, y: 520, formation: 'line' },

        'fr-milhaud': { x: 995, y: 635, angle: NW, status: 'engaged', strength: 2300 },
        'fr-kellermann': { x: 865, y: 645, angle: N, status: 'engaged', strength: 2700 },
        'fr-guard-cav': { x: 945, y: 725, angle: N, status: 'engaged', strength: 3000 },
        'fr-bachelu': { x: 985, y: 845, angle: N },
        'fr-allix': { x: 1155, y: 755, angle: N, status: 'steady', formation: 'line' },
        'fr-donzelot': { x: 1325, y: 875, angle: N, status: 'steady', formation: 'line' },
        'fr-marcognet': { x: 1455, y: 885, angle: N, status: 'steady', formation: 'line' },

        'fr-simmer': { x: 1585, y: 1025, angle: 0.1 },
        'fr-jeannin': { x: 1545, y: 1095, angle: 0.15 },
        'fr-domon': { x: 1715, y: 955, angle: 0.05 },

        'pr-losthin': { x: 2015, y: 875, angle: W, visible: true },
        'pr-hiller': { x: 2055, y: 995, angle: W, visible: true },
        'pr-ryssel': { x: 2155, y: 1085, angle: W, visible: true },
        'pr-cav-bulow': { x: 1935, y: 925, angle: W, visible: true },
        'pr-art-bulow': { x: 2025, y: 1045, angle: W, visible: true, firing: true },
        'pr-blucher-hq': { x: 2105, y: 975, visible: true },
      },
      arrows: [
        arrow('ar-ney-1', 'france', 'charge', 1025, 810, 1005, 710, 965, 585, 20, 'Ney’s Cavalry'),
        arrow('ar-ney-2', 'france', 'charge', 880, 825, 870, 725, 845, 578, 19),
        arrow('ar-ney-3', 'france', 'charge', 960, 845, 925, 755, 905, 600, 16),
        arrow('ar-pr-1', 'prussia', 'advance', 2195, 955, 2045, 975, 1875, 1015, 18, 'Bülow IV Corps'),
      ],
      burnSites: [
        { id: 'bn-houg', x: 698, y: 762, intensity: 1.45 },
        { id: 'bn-houg-2', x: 718, y: 780, intensity: 1.15 },
      ],
      portraitVisibility: { 'pt-blucher': true, 'pt-bulow': true, 'pt-zieten': false },
      bursts: [
        { kind: 'volley', x1: 805, y1: 540, x2: 855, y2: 540 },
        { kind: 'volley', x1: 935, y1: 548, x2: 995, y2: 548 },
        { kind: 'cannon', x1: 2025, y1: 1045, x2: 1620, y2: 1045 },
      ],
    },
    {
      id: 'kf-6',
      timeLabel: '18:15',
      title: 'Fall of La Haye Sainte & Plancenoit',
      caption:
        'Out of ammunition, the defenders of La Haye Sainte abandon the farm—exposing Wellington’s center. Meanwhile Blücher’s Prussians storm Plancenoit on Napoleon’s rear flank.',
      duration: 6.0,
      units: {
        'br-lhs': { x: 1105, y: 545, status: 'wavering', strength: 90, firing: false },
        'fr-allix': { x: 1112, y: 668, angle: N, firing: true, status: 'engaged', strength: 2200 },
        'fr-donzelot': { x: 1215, y: 685, angle: N, firing: true, status: 'engaged', strength: 2400 },
        'fr-milhaud': { x: 1015, y: 795, angle: N, strength: 1650, status: 'steady' },
        'fr-kellermann': { x: 875, y: 805, angle: N, strength: 1950, status: 'steady' },
        'fr-guard-cav': { x: 965, y: 855, angle: N, strength: 2150, status: 'steady' },

        'br-cooke': { x: 825, y: 515, formation: 'line', firing: true, strength: 2500 },
        'br-alten': { x: 975, y: 515, formation: 'line', firing: true, strength: 3900 },
        'al-kruse': { x: 1065, y: 495, formation: 'line', firing: true, strength: 1950 },
        'br-clinton': { x: 755, y: 505, formation: 'line', strength: 4800 },
        'al-chasse': { x: 645, y: 498, angle: S, strength: 6100 },
        'br-lambert': { x: 1185, y: 525, firing: true, strength: 2100 },

        'fr-simmer': { x: 1585, y: 1085, angle: 0.25, firing: true, status: 'engaged', strength: 2800 },
        'fr-jeannin': { x: 1615, y: 1145, angle: 0.2, firing: true, status: 'engaged', strength: 2200 },
        'fr-young-guard': { x: 1565, y: 1165, angle: 0.12, firing: true, status: 'engaged', strength: 3600 },
        'pr-losthin': { x: 1765, y: 1045, angle: SW, firing: true, status: 'engaged', strength: 6200, visible: true },
        'pr-hiller': { x: 1715, y: 1138, angle: W, firing: true, status: 'engaged', strength: 5800, visible: true },
        'pr-ryssel': { x: 1795, y: 1195, angle: NW, firing: true, status: 'engaged', strength: 6300, visible: true },
        'pr-art-bulow': { x: 1915, y: 1095, angle: W, firing: true, visible: true },
        'pr-zieten': { x: 2045, y: 585, angle: W, visible: true },

        'fr-mid-guard': { x: 1115, y: 1065, angle: N },
        'fr-old-guard': { x: 1235, y: 1125, angle: N },
      },
      arrows: [
        arrow('ar-lhs', 'france', 'advance', 1145, 745, 1122, 695, 1112, 625, 16, 'La Haye Sainte'),
        arrow('ar-pl-1', 'prussia', 'charge', 1945, 1025, 1845, 1075, 1705, 1128, 20, 'Plancenoit'),
        arrow('ar-pl-2', 'prussia', 'advance', 1965, 1155, 1865, 1175, 1725, 1165, 17),
        arrow('ar-yg', 'france', 'advance', 1245, 1185, 1405, 1178, 1555, 1165, 16, 'Young Guard'),
        arrow('ar-zi', 'prussia', 'advance', 2265, 555, 2145, 575, 1985, 595, 16, 'Zieten'),
      ],
      burnSites: [
        { id: 'bn-houg', x: 698, y: 762, intensity: 1.1 },
        { id: 'bn-lhs', x: 1112, y: 682, intensity: 1.1 },
        { id: 'bn-pl', x: 1656, y: 1145, intensity: 1.35 },
      ],
      portraitVisibility: { 'pt-blucher': true, 'pt-bulow': true, 'pt-zieten': true },
      flagFactions: { 'fl-lhs': 'france', 'fl-plan': 'prussia', 'fl-houg': 'britain' },
      bursts: [
        { kind: 'volley', x1: 1630, y1: 1115, x2: 1630, y2: 1175 },
        { kind: 'volley', x1: 1695, y1: 1105, x2: 1695, y2: 1170 },
        { kind: 'cannon', x1: 1915, y1: 1095, x2: 1615, y2: 1145 },
      ],
    },
    {
      id: 'kf-7',
      timeLabel: '19:30',
      title: 'Advance & Repulse of the Imperial Guard',
      caption:
        'Napoleon commits his invincible Middle Guard in a final gamble. Rising from the corn, Maitland’s British Guards shatter the attack as Zieten’s Prussians break the French right.',
      duration: 7.0,
      units: {
        'fr-mid-guard': { x: 955, y: 595, angle: NW, formation: 'column', firing: true, status: 'wavering', strength: 2400 },
        'fr-old-guard': { x: 1145, y: 985, angle: N, formation: 'square', strength: 4200 },
        'br-cooke': { x: 875, y: 522, angle: S, formation: 'line', firing: true, status: 'engaged', strength: 2100 },
        'br-clinton': { x: 785, y: 538, angle: S, formation: 'line', firing: true, status: 'engaged', strength: 4400 },
        'al-chasse': { x: 695, y: 552, angle: S, formation: 'line', firing: true, strength: 5800 },

        'pr-zieten': { x: 1695, y: 695, angle: SW, firing: true, status: 'engaged', strength: 8100, visible: true },
        'br-vivian': { x: 1035, y: 575, angle: S, status: 'engaged' },
        'br-vandeleur': { x: 1145, y: 585, angle: S, status: 'engaged' },
        'fr-durutte': { x: 1615, y: 865, status: 'wavering', strength: 1900 },
        'fr-marcognet': { x: 1485, y: 955, status: 'wavering', strength: 1800 },
        'fr-donzelot': { x: 1295, y: 885, status: 'wavering', strength: 1900 },

        'pr-hiller': { x: 1615, y: 1165, angle: W, firing: true, visible: true },
        'pr-losthin': { x: 1665, y: 1075, angle: SW, firing: true, visible: true },
        'fr-young-guard': { x: 1465, y: 1215, angle: 0.2, status: 'wavering', strength: 2100 },
        'fr-simmer': { x: 1455, y: 1125, status: 'wavering', strength: 1700 },
      },
      arrows: [
        arrow('ar-mg', 'france', 'advance', 1110, 995, 1025, 795, 948, 610, 20, 'Imperial Guard'),
        arrow('ar-mg-r', 'france', 'retreat', 935, 615, 995, 745, 1065, 865, 14),
        arrow('ar-zi-2', 'prussia', 'charge', 1945, 615, 1815, 655, 1665, 745, 22, 'Zieten'),
        arrow('ar-all-adv', 'britain', 'advance', 885, 535, 915, 645, 955, 755, 18, 'General Advance'),
        arrow('ar-pl-3', 'prussia', 'charge', 1735, 1145, 1625, 1165, 1495, 1195, 19),
      ],
      burnSites: [
        { id: 'bn-houg', x: 698, y: 762, intensity: 0.8 },
        { id: 'bn-lhs', x: 1112, y: 682, intensity: 1.0 },
        { id: 'bn-pl', x: 1656, y: 1145, intensity: 1.65 },
        { id: 'bn-lba', x: 1198, y: 1035, intensity: 0.75 },
      ],
      portraitVisibility: { 'pt-blucher': true, 'pt-bulow': true, 'pt-zieten': true },
      flagFactions: { 'fl-lhs': 'britain', 'fl-plan': 'prussia', 'fl-houg': 'britain' },
      bursts: [
        { kind: 'volley', x1: 830, y1: 542, x2: 925, y2: 545 },
        { kind: 'volley', x1: 750, y1: 562, x2: 830, y2: 560 },
        { kind: 'volley', x1: 1655, y1: 705, x2: 1735, y2: 735 },
        { kind: 'cannon', x1: 1915, y1: 1095, x2: 1475, y2: 1185 },
      ],
    },
  ];

  return {
    mapPreset: 'waterloo',
    customMapUrl: null,
    title: 'Battle of Waterloo',
    subtitle: '18 June 1815',
    units,
    arrows: initialArrows,
    flags,
    portraits,
    labels: [],
    burnSites,
    decals: [],
    keyframes,
  };
}

export function createBlankScenario(preset: MapPresetId): BattleScene {
  return {
    mapPreset: preset,
    customMapUrl: null,
    title: preset === 'briefing' ? 'Order of Battle' : 'Custom Battlefield',
    subtitle: '1815',
    units: [],
    arrows: [],
    flags: [],
    portraits: [],
    labels: [],
    burnSites: [],
    decals: [],
    keyframes: [],
  };
}
