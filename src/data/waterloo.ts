import {
  WORLD_SCALE,
  type BattleArrow,
  type BattleFlag,
  type BattlePortrait,
  type BattleScene,
  type BattleUnit,
  type BurnSite,
  type MapPresetId,
} from '../types/battle';
import {
  make16BattalionDivision,
  makeArrow,
  makePresetPortrait,
  makeUnit,
} from './formationHelpers';
import { buildWaterlooChronicle } from './waterlooChronicle';

const S = WORLD_SCALE; // 4000 / 2400 = 1.66667
const N = -Math.PI / 2;
const SO = Math.PI / 2;
const W = Math.PI;
const px = (v: number) => Math.round(v * S);

export function createBlankScenario(preset: MapPresetId = 'plains'): BattleScene {
  return {
    mapPreset: preset,
    title: preset === 'plains' ? 'Open Plains' : 'Tactical Briefing',
    subtitle: 'Custom sandbox map',
    units: [],
    arrows: [],
    flags: [],
    portraits: [],
    labels: [],
    burnSites: [],
    decals: [],
    keyframes: [
      {
        id: 'kf-1',
        timeLabel: '12:00',
        title: 'Opening Phase',
        caption: 'Arrange battalions, brigades, artillery, arrows, and portraits to build your own battle narrative.',
        duration: 5,
        units: {},
        arrows: [],
        burnSites: [],
      },
    ],
  };
}

export function createWaterlooScenario(): BattleScene {
  const units: BattleUnit[] = [
    // ==================== FRENCH EMPIRE (L'Armée du Nord) ====================
    // II Corps — Reille (Left Wing, opposite Hougoumont) — 16 battalions per division (4×4 tight 2×2 brigade clusters)
    ...make16BattalionDivision(
      'fr-jerome',
      'II Corps (Reille)',
      '6th Division (Jérôme)',
      'france',
      'infantry',
      px(720),
      px(932),
      N,
      ['1st Bde · 1st Light', '2nd Bde · 3rd Line', '3rd Bde · 1st Line', '4th Bde · 2nd Line'],
      7600,
      { firing: true }
    ),
    ...make16BattalionDivision(
      'fr-foy',
      'II Corps (Reille)',
      '9th Division (Foy)',
      'france',
      'infantry',
      px(872),
      px(962),
      N,
      ['1st Bde · 92nd Line', '2nd Bde · 93rd Line', '3rd Bde · 4th Light', '4th Bde · 100th Line'],
      4800
    ),
    ...make16BattalionDivision(
      'fr-bachelu',
      'II Corps (Reille)',
      '5th Division (Bachelu)',
      'france',
      'infantry',
      px(1015),
      px(955),
      N,
      ['1st Bde · 2nd Light', '2nd Bde · 61st Line', '3rd Bde · 72nd Line', '4th Bde · 108th Line'],
      4100
    ),
    ...make16BattalionDivision(
      'fr-pire',
      'II Corps (Reille)',
      '2nd Cavalry Div (Piré)',
      'france',
      'light_cavalry',
      px(548),
      px(958),
      N,
      ['1st Chasseurs', '6th Chasseurs', '5th Lancers', '6th Lancers'],
      1900,
      { brigadeTypes: ['light_cavalry', 'light_cavalry', 'lancers', 'lancers'] }
    ),
    makeUnit(
      'fr-art-reille',
      'II Corps Artillery',
      'II Corps (Reille)',
      'Corps Artillery (Pelletier)',
      'france',
      'artillery',
      px(842),
      px(896),
      N,
      320,
      { guns: 8, scale: 'division', firing: true }
    ),
    makeUnit(
      'fr-art-foy',
      '9th Div Battery',
      'II Corps (Reille)',
      '9th Division (Foy)',
      'france',
      'artillery',
      px(945),
      px(906),
      N,
      210,
      { guns: 6, scale: 'brigade' }
    ),
    makeUnit(
      'fr-art-bachelu',
      '5th Div Battery',
      'II Corps (Reille)',
      '5th Division (Bachelu)',
      'france',
      'artillery',
      px(1098),
      px(912),
      N,
      210,
      { guns: 6, scale: 'brigade' }
    ),
    makeUnit(
      'fr-art-jerome',
      '6th Div Battery',
      'II Corps (Reille)',
      '6th Division (Jérôme)',
      'france',
      'artillery',
      px(668),
      px(918),
      N + 0.08,
      210,
      { guns: 6, scale: 'brigade' }
    ),

    // I Corps — d'Erlon (Right Wing, facing La Haye Sainte & Papelotte)
    ...make16BattalionDivision(
      'fr-quiot',
      "I Corps (d'Erlon)",
      '1st Division (Quiot)',
      'france',
      'infantry',
      px(1235),
      px(995),
      N,
      ['1st Bde · 54th Line', '2nd Bde · 55th Line', '3rd Bde · 28th Line', '4th Bde · 105th Line'],
      4100
    ),
    ...make16BattalionDivision(
      'fr-donzelot',
      "I Corps (d'Erlon)",
      '2nd Division (Donzelot)',
      'france',
      'infantry',
      px(1365),
      px(998),
      N,
      ['1st Bde · 13th Light', '2nd Bde · 17th Line', '3rd Bde · 19th Line', '4th Bde · 51st Line'],
      5100
    ),
    ...make16BattalionDivision(
      'fr-marcognet',
      "I Corps (d'Erlon)",
      '3rd Division (Marcognet)',
      'france',
      'infantry',
      px(1495),
      px(1002),
      N,
      ['1st Bde · 21st Line', '2nd Bde · 46th Line', '3rd Bde · 25th Line', '4th Bde · 45th Line'],
      4200
    ),
    ...make16BattalionDivision(
      'fr-durutte',
      "I Corps (d'Erlon)",
      '4th Division (Durutte)',
      'france',
      'infantry',
      px(1625),
      px(1004),
      N,
      ['1st Bde · 8th Line', '2nd Bde · 29th Line', '3rd Bde · 85th Line', '4th Bde · 95th Line'],
      3900
    ),
    ...make16BattalionDivision(
      'fr-jacquinot',
      "I Corps (d'Erlon)",
      '1st Cavalry Div (Jacquinot)',
      'france',
      'light_cavalry',
      px(1765),
      px(982),
      N,
      ['7th Hussars', '3rd Chasseurs', '3rd Lancers', '4th Lancers'],
      1550,
      { brigadeTypes: ['light_cavalry', 'light_cavalry', 'lancers', 'lancers'] }
    ),
    makeUnit(
      'fr-art-durutte',
      '4th Div Horse Battery',
      "I Corps (d'Erlon)",
      '4th Division (Durutte)',
      'france',
      'artillery',
      px(1692),
      px(928),
      N,
      220,
      { guns: 6, scale: 'brigade' }
    ),
    makeUnit(
      'fr-art-derlon',
      'I Corps Artillery',
      "I Corps (d'Erlon)",
      'Corps Artillery (Dessalles)',
      'france',
      'artillery',
      px(1432),
      px(936),
      N,
      300,
      { guns: 8, scale: 'division' }
    ),

    // The Grand Battery (80 guns along La Belle Alliance spur)
    makeUnit('fr-gb-1', 'Grand Battery W', 'Reserve Artillery', 'Grand Battery (I/II Corps)', 'france', 'artillery', px(1265), px(908), N, 480, {
      guns: 10,
      scale: 'division',
    }),
    makeUnit('fr-gb-2', 'Grand Battery C', 'Reserve Artillery', 'Grand Battery (Guard/VI)', 'france', 'artillery', px(1395), px(912), N, 540, {
      guns: 10,
      scale: 'division',
    }),
    makeUnit('fr-gb-3', 'Grand Battery E', 'Reserve Artillery', 'Grand Battery (Right Spur)', 'france', 'artillery', px(1525), px(918), N, 480, {
      guns: 10,
      scale: 'division',
    }),

    // VI Corps — Lobau (Center Reserve)
    ...make16BattalionDivision(
      'fr-simmer',
      'VI Corps (Lobau)',
      '19th Division (Simmer)',
      'france',
      'infantry',
      px(1095),
      px(1108),
      N,
      ['1st Bde · 5th Line', '2nd Bde · 11th Line', '3rd Bde · 27th Line', '4th Bde · 84th Line'],
      3900
    ),
    ...make16BattalionDivision(
      'fr-jeannin',
      'VI Corps (Lobau)',
      '20th Division (Jeannin)',
      'france',
      'infantry',
      px(958),
      px(1112),
      N,
      ['1st Bde · 5th Light', '2nd Bde · 10th Line', '3rd Bde · 47th Line', '4th Bde · 107th Line'],
      3100
    ),
    ...make16BattalionDivision(
      'fr-domon',
      'VI Corps (Lobau)',
      '3rd & 5th Cav Div (Domon)',
      'france',
      'light_cavalry',
      px(1310),
      px(1102),
      N,
      ['4th Chasseurs', '9th Chasseurs', '1st Lancers', '11th Chasseurs'],
      2300,
      { brigadeTypes: ['light_cavalry', 'light_cavalry', 'lancers', 'light_cavalry'] }
    ),
    makeUnit(
      'fr-art-lobau',
      'VI Corps Battery',
      'VI Corps (Lobau)',
      'Corps Artillery (Noury)',
      'france',
      'artillery',
      px(1028),
      px(1062),
      N,
      240,
      { guns: 6, scale: 'brigade' }
    ),

    // III & IV Reserve Cavalry Corps (Kellermann & Milhaud)
    ...make16BattalionDivision(
      'fr-kellermann',
      'III Cavalry Corps (Kellermann)',
      "11th & 12th Divs (L'Héritier)",
      'france',
      'heavy_cavalry',
      px(828),
      px(1078),
      N,
      ['2nd/7th Dragoons', '8th/11th Cuirassiers', '1st/2nd Carabiniers', '2nd/3rd Cuirassiers'],
      3400,
      { brigadeTypes: ['cavalry', 'heavy_cavalry', 'heavy_cavalry', 'heavy_cavalry'] }
    ),
    ...make16BattalionDivision(
      'fr-milhaud',
      'IV Cavalry Corps (Milhaud)',
      '13th & 14th Divs (Wathier/Delort)',
      'france',
      'heavy_cavalry',
      px(1485),
      px(1102),
      N,
      ['1st/4th Cuirassiers', '7th/12th Cuirassiers', '5th/10th Cuirassiers', '6th/9th Cuirassiers'],
      2900
    ),
    makeUnit(
      'fr-art-kellermann',
      'III Cav Horse Battery',
      'III Cavalry Corps (Kellermann)',
      'Corps Horse Artillery',
      'france',
      'artillery',
      px(912),
      px(1082),
      N,
      190,
      { guns: 6, scale: 'brigade' }
    ),
    makeUnit(
      'fr-art-milhaud',
      'IV Cav Horse Battery',
      'IV Cavalry Corps (Milhaud)',
      'Corps Horse Artillery',
      'france',
      'artillery',
      px(1408),
      px(1098),
      N,
      190,
      { guns: 6, scale: 'brigade' }
    ),

    // Imperial Guard — Young Guard, Middle Guard, Old Guard, Guard Cavalry & Guard Artillery
    ...make16BattalionDivision(
      'fr-young-guard',
      'Imperial Guard',
      'Young Guard (Duhesme)',
      'france',
      'guard',
      px(1080),
      px(1205),
      N,
      ['1st Tirailleurs', '3rd Tirailleurs', '1st Voltigeurs', '3rd Voltigeurs'],
      4200
    ),
    ...make16BattalionDivision(
      'fr-mid-guard',
      'Imperial Guard',
      'Middle Guard (Morand)',
      'france',
      'guard',
      px(1218),
      px(1258),
      N,
      ['3rd Grenadiers', '4th Grenadiers', '3rd Chasseurs', '4th Chasseurs'],
      4100
    ),
    ...make16BattalionDivision(
      'fr-old-guard',
      'Imperial Guard',
      'Old Guard (Friant)',
      'france',
      'guard',
      px(1365),
      px(1258),
      N,
      ['1st Grenadiers', '2nd Grenadiers', '1st Chasseurs', '2nd Chasseurs'],
      4800
    ),
    ...make16BattalionDivision(
      'fr-guard-cav',
      'Imperial Guard',
      'Guard Cavalry (Guyot & Lefebvre)',
      'france',
      'heavy_cavalry',
      px(1510),
      px(1202),
      N,
      ['Horse Grenadiers', 'Empress Dragoons', 'Guard Chasseurs', 'Red Lancers'],
      3600,
      { brigadeTypes: ['heavy_cavalry', 'cavalry', 'light_cavalry', 'lancers'] }
    ),
    makeUnit('fr-guard-art', 'Guard Artillery', 'Imperial Guard', 'Guard Artillery (Desvaux)', 'france', 'artillery', px(1218), px(1335), N, 420, {
      guns: 8,
      scale: 'division',
    }),
    makeUnit('fr-napoleon-hq', 'Imperial HQ', 'Imperial Guard', 'Imperial Headquarters', 'france', 'hq', px(1218), px(1148), N, 300, {
      scale: 'battalion',
    }),

    // ==================== ANGLO-ALLIED ARMY (Wellington) ====================
    // Forward Strongpoints
    makeUnit('br-hougoumont', 'Coldstream & 3rd Gds', 'I Corps (Orange)', '1st British Div (Cooke)', 'britain', 'guard', px(706), px(768), SO, 1800, {
      scale: 'battalion',
      firing: true,
    }),
    makeUnit('br-lhs', '2nd KGL Light Bn', 'I Corps (Orange)', '3rd British Div (Alten)', 'hanover', 'skirmisher', px(1110), px(682), SO, 420, {
      scale: 'battalion',
    }),
    ...make16BattalionDivision(
      'al-papelotte',
      'I Corps (Orange)',
      '2nd Dutch-Belgian (Perponcher)',
      'allied',
      'infantry',
      px(1640),
      px(702),
      SO,
      ['2nd Nassau · 1st', '2nd Nassau · 2nd', '2nd Nassau · 3rd', 'Orange-Nassau 28th'],
      3200
    ),

    // II Corps — Lord Hill (Right Wing)
    ...make16BattalionDivision(
      'al-chasse',
      'II Corps (Hill)',
      '3rd Dutch-Belgian (Chassé)',
      'allied',
      'infantry',
      px(382),
      px(585),
      SO,
      ['1st Bde · Detmers A', '1st Bde · Detmers B', "2nd Bde · D'Aubremé A", "2nd Bde · D'Aubremé B"],
      6400
    ),
    makeUnit('br-mitchell', '4th Bde (Mitchell)', 'II Corps (Hill)', '4th British Div (Colville)', 'britain', 'infantry', px(548), px(575), SO, 1800, {
      scale: 'brigade',
    }),
    ...make16BattalionDivision(
      'br-clinton',
      'II Corps (Hill)',
      '2nd British Div (Clinton)',
      'britain',
      'infantry',
      px(685),
      px(490),
      SO,
      ['3rd Light Bde (Adam)', '1st KGL Bde (Du Plat)', '3rd Hanoverian (Halkett)', '2nd Div Reserve'],
      6200
    ),

    // I Corps — Prince of Orange
    ...make16BattalionDivision(
      'br-cooke',
      'I Corps (Orange)',
      '1st British Div (Cooke)',
      'britain',
      'guard',
      px(845),
      px(555),
      SO,
      ['1st Gds · 2nd/1st', '1st Gds · 3rd/1st', '2nd Gds · Coldstream', '2nd Gds · 3rd Guards'],
      3800
    ),
    ...make16BattalionDivision(
      'br-alten',
      'I Corps (Orange)',
      '3rd British Div (Alten)',
      'britain',
      'infantry',
      px(1015),
      px(562),
      SO,
      ['5th Brit Bde (Halkett)', '2nd KGL Bde (Ompteda)', '1st Han Bde (Kielman.)', '3rd Div Reserve'],
      6500
    ),
    makeUnit('al-bylandt', '1st Bde (Bylandt)', 'I Corps (Orange)', '2nd Dutch-Belgian (Perponcher)', 'allied', 'infantry', px(1248), px(592), SO, 3200, {
      scale: 'brigade',
    }),

    // Reserve Corps — Picton, Lambert, Brunswick, Nassau
    ...make16BattalionDivision(
      'br-picton',
      'Reserve (Picton)',
      '5th British Div (Picton)',
      'britain',
      'infantry',
      px(1345),
      px(520),
      SO,
      ['8th Brit Bde (Kempt)', '9th Brit Bde (Pack)', 'Highland Brigade', '5th Div Reserve'],
      4900
    ),
    makeUnit('br-best', '4th Hanoverian (Best)', 'Reserve (Picton)', '6th British Div (Cole)', 'hanover', 'infantry', px(1515), px(534), SO, 2500, {
      scale: 'brigade',
    }),
    makeUnit('br-lambert', '10th Bde (Lambert)', 'Reserve (Picton)', '6th British Div (Cole)', 'britain', 'infantry', px(1145), px(368), SO, 2300, {
      scale: 'brigade',
    }),
    ...make16BattalionDivision(
      'al-brunswick',
      'Reserve (Picton)',
      'Brunswick Corps',
      'brunswick',
      'infantry',
      px(932),
      px(408),
      SO,
      ['Avant-Garde & Guard', '1st Line · Light', '2nd Line · Guard', '3rd Line & Reserve'],
      5400
    ),
    makeUnit('al-kruse', '1st Nassau (Kruse)', 'Reserve (Picton)', 'Nassau Contingent (Kruse)', 'allied', 'infantry', px(1085), px(448), SO, 2900, {
      scale: 'brigade',
    }),

    // Royal & Allied Artillery along Mont-Saint-Jean ridge
    makeUnit('br-art-1', 'Guards & Bolton Batts', 'Royal Artillery', 'I Corps Artillery', 'britain', 'artillery', px(845), px(612), SO, 220, {
      guns: 6,
      scale: 'division',
    }),
    makeUnit('br-art-2', 'Mercer & Lloyd Batts', 'Royal Artillery', 'Reserve Artillery', 'britain', 'artillery', px(1035), px(612), SO, 260, {
      guns: 6,
      scale: 'division',
    }),
    makeUnit('br-art-3', 'Rogers & Rettberg', 'Royal Artillery', 'Left Wing Artillery', 'britain', 'artillery', px(1345), px(578), SO, 240, {
      guns: 6,
      scale: 'division',
    }),
    makeUnit('br-art-hill', 'Symes & Napier Batts', 'II Corps (Hill)', '2nd Div Artillery', 'britain', 'artillery', px(618), px(534), SO, 210, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('br-art-brunswick', 'Heinemann Battery', 'Reserve (Picton)', 'Brunswick Artillery', 'brunswick', 'artillery', px(945), px(586), SO, 190, {
      guns: 6,
      scale: 'brigade',
    }),
    makeUnit('br-art-pap', 'Byleveld & Rettberg', 'Reserve (Picton)', 'Left Flank Battery', 'allied', 'artillery', px(1572), px(626), SO, 200, {
      guns: 6,
      scale: 'brigade',
    }),

    // Allied Cavalry Corps — Lord Uxbridge
    ...make16BattalionDivision(
      'br-household',
      'Cavalry Corps (Uxbridge)',
      '1st Household Bde (Somerset)',
      'britain',
      'heavy_cavalry',
      px(1015),
      px(475),
      SO,
      ['1st Life Guards', '2nd Life Guards', 'Royal Horse Guards', '1st King Dragoon Gds'],
      1220
    ),
    ...make16BattalionDivision(
      'br-union',
      'Cavalry Corps (Uxbridge)',
      '2nd Union Bde (Ponsonby)',
      'britain',
      'heavy_cavalry',
      px(1310),
      px(425),
      SO,
      ['1st Royal Dragoons', '2nd Scots Greys', '6th Inniskilling', 'Union Reserve Sqdn'],
      1200
    ),
    makeUnit('br-dornberg', '3rd & 5th Bdes (Dörnberg/Grant)', 'Cavalry Corps (Uxbridge)', 'Light Cavalry Brigades', 'hanover', 'light_cavalry', px(795), px(425), SO, 2200, {
      scale: 'brigade',
    }),
    makeUnit('br-aren', '7th Bde · KGL Dragoons', 'Cavalry Corps (Uxbridge)', 'Medium & Heavy Reserve', 'hanover', 'cavalry', px(895), px(352), SO, 1080, {
      scale: 'brigade',
    }),
    makeUnit('al-trip', 'Heavy Carabiniers (Trip)', 'Cavalry Corps (Uxbridge)', 'Dutch-Belgian Cavalry (Collaert)', 'allied', 'heavy_cavalry', px(695), px(382), SO, 1230, {
      scale: 'brigade',
    }),
    makeUnit('al-merlen', 'Light Cav (Ghigny/Merlen)', 'Cavalry Corps (Uxbridge)', 'Dutch-Belgian Cavalry (Collaert)', 'allied', 'light_cavalry', px(575), px(405), SO, 1850, {
      scale: 'brigade',
    }),
    makeUnit('br-vandeleur', '4th Light Bde (Vandeleur)', 'Cavalry Corps (Uxbridge)', 'Light Cavalry Brigades', 'britain', 'light_cavalry', px(1625), px(520), SO, 1200, {
      scale: 'brigade',
    }),
    makeUnit('br-vivian', '6th Light Bde (Vivian)', 'Cavalry Corps (Uxbridge)', 'Light Cavalry Brigades', 'britain', 'light_cavalry', px(1765), px(535), SO, 1300, {
      scale: 'brigade',
    }),
    makeUnit('br-wellington-hq', 'Wellington HQ', 'I Corps (Orange)', 'Allied High Command', 'britain', 'hq', px(1090), px(420), SO, 260, {
      scale: 'battalion',
    }),

    // ==================== PRUSSIAN ARMY (Blücher — arrives gradually down eastern roads) ====================
    makeUnit('pr-cav-bulow', 'IV Corps Hussars (Pr. William)', 'IV Corps (Bülow)', 'IV Corps Cavalry Reserve', 'prussia', 'light_cavalry', px(2415), px(608), W, 1650, {
      scale: 'brigade',
      visible: false,
      arriveTimeMinutes: 12 * 60 + 45,
      waypoints: [
        { x: px(2280), y: px(680) },
        { x: px(2200), y: px(810) },
        { x: px(2040), y: px(1015) },
        { x: px(1935), y: px(925) },
      ],
    }),
    makeUnit('pr-uhlan-bulow', '2nd Silesian Uhlans (Bülow)', 'IV Corps (Bülow)', 'IV Corps Cavalry Reserve', 'prussia', 'lancers', px(2422), px(622), W, 1150, {
      scale: 'brigade',
      visible: false,
      arriveTimeMinutes: 13 * 60 + 15,
      waypoints: [
        { x: px(2280), y: px(680) },
        { x: px(2200), y: px(810) },
        { x: px(2040), y: px(1015) },
        { x: px(1965), y: px(965) },
      ],
    }),
    makeUnit('pr-drag-bulow', '1st W. Prussian Dragoons', 'IV Corps (Bülow)', 'IV Corps Cavalry Reserve', 'prussia', 'cavalry', px(2428), px(600), W, 980, {
      scale: 'brigade',
      visible: false,
      arriveTimeMinutes: 13 * 60 + 50,
      waypoints: [
        { x: px(2280), y: px(680) },
        { x: px(2200), y: px(810) },
        { x: px(2040), y: px(1015) },
        { x: px(1995), y: px(1010) },
      ],
    }),
    makeUnit('pr-blucher-hq', 'Blücher HQ', 'IV Corps (Bülow)', 'Prussian High Command', 'prussia', 'hq', px(2420), px(616), W, 240, {
      scale: 'battalion',
      visible: false,
      arriveTimeMinutes: 13 * 60 + 5,
      waypoints: [
        { x: px(2280), y: px(680) },
        { x: px(2200), y: px(810) },
        { x: px(2105), y: px(960) },
      ],
    }),
    ...make16BattalionDivision(
      'pr-losthin',
      'IV Corps (Bülow)',
      '15th Brigade (Losthin)',
      'prussia',
      'infantry',
      px(2425),
      px(610),
      W,
      ['18th Infantry', '3rd Silesian', '4th Silesian', 'Fusilier Bn'],
      7200,
      {
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 13 * 60 + 30,
        waypoints: [
          { x: px(2280), y: px(680) },
          { x: px(2200), y: px(810) },
          { x: px(2040), y: px(1015) },
          { x: px(1885), y: px(1080) },
          { x: px(1795), y: px(1005) },
        ],
      }
    ),
    ...make16BattalionDivision(
      'pr-hiller',
      'IV Corps (Bülow)',
      '16th Brigade (Hiller)',
      'prussia',
      'infantry',
      px(2435),
      px(612),
      W,
      ['15th Infantry', '1st Silesian', '2nd Silesian', 'Jäger Detachment'],
      6800,
      {
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 14 * 60 + 15,
        waypoints: [
          { x: px(2280), y: px(680) },
          { x: px(2200), y: px(810) },
          { x: px(2040), y: px(1015) },
          { x: px(1875), y: px(1120) },
          { x: px(1755), y: px(1152) },
        ],
      }
    ),
    makeUnit('pr-art-bulow', 'IV Corps Artillery', 'IV Corps (Bülow)', 'IV Corps Artillery', 'prussia', 'artillery', px(2430), px(616), W, 360, {
      guns: 8,
      scale: 'division',
      visible: false,
      arriveTimeMinutes: 14 * 60 + 35,
      waypoints: [
        { x: px(2280), y: px(680) },
        { x: px(2200), y: px(810) },
        { x: px(2040), y: px(1015) },
        { x: px(1935), y: px(1095) },
      ],
    }),
    ...make16BattalionDivision(
      'pr-ryssel',
      'IV Corps (Bülow)',
      '14th Brigade (Ryssel)',
      'prussia',
      'infantry',
      px(2440),
      px(614),
      W,
      ['11th Infantry', '1st Pomeranian', '2nd Pomeranian', 'Landwehr'],
      6900,
      {
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 15 * 60,
        waypoints: [
          { x: px(2280), y: px(680) },
          { x: px(2200), y: px(810) },
          { x: px(2040), y: px(1015) },
          { x: px(1885), y: px(1145) },
          { x: px(1815), y: px(1245) },
        ],
      }
    ),
    ...make16BattalionDivision(
      'pr-zieten',
      'I Corps (Zieten)',
      '1st & 2nd Brigades (Steinmetz/Pirch)',
      'prussia',
      'infantry',
      px(2415),
      px(476),
      W,
      ['12th Infantry', '24th Infantry', '6th Infantry', 'I Corps Uhlans'],
      7860,
      {
        brigadeTypes: ['infantry', 'infantry', 'infantry', 'lancers'],
        formation: 'column',
        visible: false,
        arriveTimeMinutes: 16 * 60,
        waypoints: [
          { x: px(2120), y: px(516) },
          { x: px(1855), y: px(562) },
          { x: px(1715), y: px(685) },
        ],
      }
    ),
    makeUnit('pr-art-zieten', 'I Corps Horse Battery', 'I Corps (Zieten)', 'I Corps Artillery', 'prussia', 'artillery', px(2428), px(482), W, 230, {
      guns: 6,
      scale: 'brigade',
      visible: false,
      arriveTimeMinutes: 16 * 60 + 15,
      waypoints: [
        { x: px(2120), y: px(516) },
        { x: px(1855), y: px(562) },
        { x: px(1748), y: px(632) },
      ],
    }),
  ];

  const initialArrows: BattleArrow[] = [
    makeArrow('ar-init-1', 'france', 'advance', px(720), px(885), px(714), px(835), px(710), px(790), 22, 'Hougoumont'),
    makeArrow('ar-init-2', 'france', 'bombardment', px(1395), px(895), px(1345), px(740), px(1290), px(595), 14),
  ];

  const flags: BattleFlag[] = [
    { id: 'fl-fr-2nd', faction: 'france', x: px(760), y: px(992), scale: 0.96, label: 'II Corps', style: 'standard' },
    { id: 'fl-fr-1st', faction: 'france', x: px(1410), y: px(1025), scale: 0.96, label: 'I Corps', style: 'standard' },
    { id: 'fl-fr-guard', faction: 'france', x: px(1235), y: px(1225), scale: 1.05, label: 'Imperial Guard', style: 'standard' },
    { id: 'fl-br-main', faction: 'britain', x: px(1055), y: px(375), scale: 1.05, label: 'Anglo-Allied', style: 'standard' },
    { id: 'fl-nl-main', faction: 'allied', x: px(392), y: px(538), scale: 0.88, label: 'Netherlands', style: 'standard' },
    { id: 'fl-han-main', faction: 'hanover', x: px(1515), y: px(492), scale: 0.85, label: 'Hanover', style: 'standard' },
    { id: 'fl-bruns-main', faction: 'brunswick', x: px(945), y: px(368), scale: 0.85, label: 'Brunswick', style: 'standard' },
    { id: 'fl-pr-main', faction: 'prussia', x: px(2295), y: px(745), scale: 1.02, label: 'Prussia', style: 'standard' },
    { id: 'fl-houg', faction: 'britain', x: px(748), y: px(746), scale: 0.72, style: 'pennant' },
    { id: 'fl-lhs', faction: 'hanover', x: px(1132), y: px(668), scale: 0.72, style: 'pennant' },
    { id: 'fl-pap', faction: 'allied', x: px(1616), y: px(694), scale: 0.68, style: 'pennant' },
    { id: 'fl-plan', faction: 'france', x: px(1672), y: px(1126), scale: 0.72, style: 'pennant' },
  ];

  const portraits: BattlePortrait[] = [
    makePresetPortrait('pt-napoleon', 'napoleon', px(1218), px(1405), {
      scale: 0.94,
      name: 'Napoleon',
      title: 'Emperor of the French',
      attachedUnitId: 'fr-napoleon-hq',
      offsetX: 0,
      offsetY: px(255),
      anchorX: px(1218),
      anchorY: px(1162),
    }),
    makePresetPortrait('pt-wellington', 'wellington', px(1090), px(225), {
      scale: 0.94,
      name: 'Wellington',
      title: 'Allied Commander',
      attachedUnitId: 'br-wellington-hq',
      offsetX: 0,
      offsetY: -px(195),
      anchorX: px(1090),
      anchorY: px(406),
    }),
    makePresetPortrait('pt-reille', 'reille', px(965), px(1045), {
      scale: 0.74,
      name: 'General Reille',
      title: 'II French Corps',
      attachedUnitId: 'fr-bachelu-1',
      offsetX: -px(75),
      offsetY: px(92),
    }),
    makePresetPortrait('pt-jerome', 'jerome', px(612), px(968), {
      scale: 0.72,
      name: 'Jérôme Bonaparte',
      title: '6th Division',
      attachedUnitId: 'fr-jerome-1',
      offsetX: -px(108),
      offsetY: px(36),
    }),
    makePresetPortrait('pt-foy', 'foy', px(822), px(1024), {
      scale: 0.72,
      name: 'General Foy',
      title: '9th Division',
      attachedUnitId: 'fr-foy-1',
      offsetX: -px(58),
      offsetY: px(78),
    }),
    makePresetPortrait('pt-derlon', 'derlon', px(1425), px(1062), {
      scale: 0.76,
      name: "d'Erlon",
      title: 'I French Corps',
      attachedUnitId: 'fr-donzelot-1',
      offsetX: px(32),
      offsetY: px(96),
    }),
    makePresetPortrait('pt-durutte', 'durutte', px(1735), px(1058), {
      scale: 0.7,
      name: 'General Durutte',
      title: '4th Division',
      attachedUnitId: 'fr-durutte-1',
      offsetX: px(98),
      offsetY: px(78),
    }),
    makePresetPortrait('pt-kellermann', 'kellermann', px(735), px(1148), {
      scale: 0.72,
      name: 'Kellermann',
      title: 'III Cavalry Corps',
      attachedUnitId: 'fr-kellermann-1',
      offsetX: -px(92),
      offsetY: px(72),
    }),
    makePresetPortrait('pt-lobau', 'lobau', px(1095), px(1188), {
      scale: 0.72,
      name: 'Lobau',
      title: 'VI French Corps',
      attachedUnitId: 'fr-simmer-1',
      offsetX: -px(20),
      offsetY: px(88),
    }),
    makePresetPortrait('pt-duhesme', 'duhesme', px(965), px(1265), {
      scale: 0.68,
      name: 'Duhesme',
      title: 'Young Guard',
      attachedUnitId: 'fr-young-guard-1',
      offsetX: -px(96),
      offsetY: px(68),
    }),
    makePresetPortrait('pt-friant', 'friant', px(1420), px(1335), {
      scale: 0.7,
      name: 'Friant',
      title: 'Old Guard',
      attachedUnitId: 'fr-old-guard-1',
      offsetX: px(62),
      offsetY: px(84),
    }),
    makePresetPortrait('pt-lefebvre', 'lefebvre', px(1625), px(1245), {
      scale: 0.68,
      name: 'Lefebvre-Desn.',
      title: 'Guard Cavalry',
      attachedUnitId: 'fr-guard-cav-1',
      offsetX: px(106),
      offsetY: px(52),
    }),
    makePresetPortrait('pt-chasse', 'chasse', px(292), px(512), {
      scale: 0.72,
      name: 'Chassé',
      title: '3rd Dutch Div',
      attachedUnitId: 'al-chasse-1',
      offsetX: -px(88),
      offsetY: -px(78),
    }),
    makePresetPortrait('pt-hill', 'hill', px(608), px(398), {
      scale: 0.74,
      name: 'Lord Hill',
      title: 'II Allied Corps',
      attachedUnitId: 'br-clinton-1',
      offsetX: -px(68),
      offsetY: -px(96),
    }),
    makePresetPortrait('pt-orange', 'orange', px(985), px(462), {
      scale: 0.74,
      name: 'Pr. of Orange',
      title: 'I Allied Corps',
      attachedUnitId: 'br-alten-1',
      offsetX: -px(28),
      offsetY: -px(108),
    }),
    makePresetPortrait('pt-picton', 'picton', px(1365), px(412), {
      scale: 0.74,
      name: 'Picton',
      title: '5th Division',
      attachedUnitId: 'br-picton-1',
      offsetX: px(42),
      offsetY: -px(110),
    }),
    makePresetPortrait('pt-uxbridge', 'uxbridge', px(1545), px(332), {
      scale: 0.76,
      name: 'Uxbridge',
      title: 'Allied Cavalry',
      attachedUnitId: 'br-union-1',
      offsetX: px(185),
      offsetY: -px(92),
    }),
    makePresetPortrait('pt-blucher', 'blucher', px(2180), px(1205), {
      scale: 0.9,
      name: 'Blücher',
      title: 'Prussian Army',
      attachedUnitId: 'pr-blucher-hq',
      offsetX: px(88),
      offsetY: px(195),
      visible: false,
    }),
    makePresetPortrait('pt-bulow', 'bulow', px(2235), px(742), {
      scale: 0.74,
      name: 'Bülow',
      title: 'IV Prussian Corps',
      attachedUnitId: 'pr-losthin-1',
      offsetX: px(108),
      offsetY: -px(78),
      visible: false,
    }),
    makePresetPortrait('pt-zieten', 'zieten', px(2245), px(425), {
      scale: 0.74,
      name: 'Zieten',
      title: 'I Prussian Corps',
      attachedUnitId: 'pr-zieten-1',
      offsetX: px(92),
      offsetY: -px(96),
      visible: false,
    }),
  ];

  const burnSites: BurnSite[] = [{ id: 'bn-houg', x: px(698), y: px(762), intensity: 0.92 }];

  return {
    mapPreset: 'waterloo',
    title: 'Battle of Waterloo',
    subtitle: '18 June 1815',
    units,
    arrows: initialArrows,
    flags,
    portraits,
    labels: [],
    burnSites,
    decals: [],
    keyframes: [
      {
        id: 'kf-1',
        timeLabel: '11:30',
        title: 'Opening Dispositions',
        caption:
          'Select any battalion or division, drag-orient with right-click, or double right-click an enemy to charge. Press Space to begin the battle.',
        duration: 5.5,
        units: {},
        arrows: initialArrows,
        burnSites,
        portraitVisibility: { 'pt-blucher': false, 'pt-bulow': false, 'pt-zieten': false },
      },
    ],
  };
}

/**
 * Completely separate Chronicle scenario for Waterloo (4000×2500, 16-battalion divisions
 * rendered as tight 2×2 brigade clusters matching Epic History TV reference visuals).
 */
export function createWaterlooChronicleScenario(): BattleScene {
  return buildWaterlooChronicle(createWaterlooScenario());
}
