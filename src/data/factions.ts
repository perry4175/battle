import type {
  FactionConfig,
  FactionId,
  PortraitPreset,
  UnitScale,
  UnitType,
} from '../types/battle';

export const FLAG_IMAGES: Partial<Record<FactionId, string>> = {
  britain: '/assets/aistudio/image_a0e8a303.png',
  hanover: '/assets/aistudio/image_45813cdf.png',
  brunswick: '/assets/aistudio/image_dfa9f0e5.png',
  france: '/assets/aistudio/image_39159331.png',
  prussia: '/assets/aistudio/image_5afe8f81.png',
};

export const FACTIONS: Record<FactionId, FactionConfig> = {
  france: {
    id: 'france',
    name: 'French Empire',
    shortName: 'France',
    coalition: 'french',
    colorLight: '#2852e8',
    colorDark: '#0d227d',
    colorHighlight: '#6b8eff',
    colorBorder: '#060f3a',
    arrowColor: '#2550e6',
    trimColor: '#e2bd62',
    swatch: '#1f46cf',
  },
  britain: {
    id: 'britain',
    name: 'British Army',
    shortName: 'Britain',
    coalition: 'coalition',
    colorLight: '#d92832',
    colorDark: '#7c0f16',
    colorHighlight: '#ff7078',
    colorBorder: '#3b0509',
    arrowColor: '#cf232d',
    trimColor: '#e8c973',
    swatch: '#c41f29',
  },
  allied: {
    id: 'allied',
    name: 'Netherlands',
    shortName: 'Netherlands',
    coalition: 'coalition',
    colorLight: '#e07a22',
    colorDark: '#8b4109',
    colorHighlight: '#ffb16b',
    colorBorder: '#3e1a03',
    arrowColor: '#d9721a',
    trimColor: '#f0d894',
    swatch: '#cc6b18',
  },
  hanover: {
    id: 'hanover',
    name: 'Kingdom of Hanover',
    shortName: 'Hanover',
    coalition: 'coalition',
    colorLight: '#c9333a',
    colorDark: '#731419',
    colorHighlight: '#f5767c',
    colorBorder: '#360609',
    arrowColor: '#c42e35',
    trimColor: '#f2e8cf',
    swatch: '#b5282f',
  },
  brunswick: {
    id: 'brunswick',
    name: 'Duchy of Brunswick',
    shortName: 'Brunswick',
    coalition: 'coalition',
    colorLight: '#364156',
    colorDark: '#161b26',
    colorHighlight: '#7c8db0',
    colorBorder: '#07090d',
    arrowColor: '#2d374a',
    trimColor: '#e6c24a',
    swatch: '#2a3345',
  },
  prussia: {
    id: 'prussia',
    name: 'Kingdom of Prussia',
    shortName: 'Prussia',
    coalition: 'coalition',
    colorLight: '#2d3748',
    colorDark: '#0d1118',
    colorHighlight: '#7c8ca3',
    colorBorder: '#040608',
    arrowColor: '#232c3b',
    trimColor: '#d8dee8',
    swatch: '#1e2633',
  },
  austria: {
    id: 'austria',
    name: 'Austrian Empire',
    shortName: 'Austria',
    coalition: 'coalition',
    colorLight: '#ece7d8',
    colorDark: '#a99f84',
    colorHighlight: '#ffffff',
    colorBorder: '#3a3426',
    arrowColor: '#dfd8c3',
    trimColor: '#d1a83c',
    swatch: '#ded7c3',
  },
  russia: {
    id: 'russia',
    name: 'Russian Empire',
    shortName: 'Russia',
    coalition: 'coalition',
    colorLight: '#2c7a42',
    colorDark: '#123e1f',
    colorHighlight: '#67bd7f',
    colorBorder: '#071d0e',
    arrowColor: '#266d3a',
    trimColor: '#e2bd62',
    swatch: '#236636',
  },
};

export const FACTION_LIST: FactionConfig[] = [
  FACTIONS.france,
  FACTIONS.britain,
  FACTIONS.allied,
  FACTIONS.hanover,
  FACTIONS.brunswick,
  FACTIONS.prussia,
  FACTIONS.austria,
  FACTIONS.russia,
];

export const PORTRAIT_PRESETS: PortraitPreset[] = [
  {
    id: 'napoleon',
    name: 'Napoleon',
    title: 'Emperor of the French',
    faction: 'france',
    imageUrl: '/assets/portraits/napoleon.jpg',
    variants: [
      { id: 'emperor', label: 'Emperor (1812)', imageUrl: '/assets/portraits/napoleon.jpg' },
      { id: 'arcole', label: 'Young Napoleon (Arcole)', imageUrl: '/assets/portraits/napoleon_arcole.jpg' },
      { id: 'consul', label: 'First Consul (Ingres)', imageUrl: '/assets/portraits/napoleon_consul.jpg' },
      { id: 'alps', label: 'Crossing the Alps (David)', imageUrl: '/assets/portraits/napoleon_alps.jpg' },
    ],
    initials: 'NB',
    monogramBg: '#122258',
  },
  {
    id: 'wellington',
    name: 'Wellington',
    title: 'Duke of Wellington',
    faction: 'britain',
    imageUrl: '/assets/portraits/wellington.jpg',
    variants: [
      { id: 'waterloo', label: 'Waterloo (1815)', imageUrl: '/assets/portraits/wellington.jpg' },
      { id: 'goya', label: 'Peninsular (Goya)', imageUrl: '/assets/portraits/wellington_goya.jpg' },
      { id: 'lawrence', label: 'Lawrence (1814–15)', imageUrl: '/assets/portraits/wellington_lawrence.jpg' },
    ],
    initials: 'AW',
    monogramBg: '#5b1218',
  },
  {
    id: 'blucher',
    name: 'Blücher',
    title: 'Field Marshal',
    faction: 'prussia',
    imageUrl: '/assets/portraits/blucher.jpg',
    variants: [
      { id: 'standard', label: 'Field Marshal (1815)', imageUrl: '/assets/portraits/blucher.jpg' },
      { id: 'alt', label: 'Alternate Portrait', imageUrl: '/assets/portraits/blucher_alt.jpg' },
    ],
    initials: 'GB',
    monogramBg: '#19202b',
  },
  {
    id: 'ney',
    name: 'Marshal Ney',
    title: 'Left & Center Wing',
    faction: 'france',
    imageUrl: '/assets/portraits/ney.jpg',
    variants: [
      { id: 'gerard', label: 'Prince of the Moskva (Gérard)', imageUrl: '/assets/portraits/ney.jpg' },
      { id: 'meynier', label: 'Marshal Ney (Meynier)', imageUrl: '/assets/portraits/ney_alt.jpg' },
    ],
    initials: 'MN',
    monogramBg: '#152766',
  },
  {
    id: 'grouchy',
    name: 'Marshal Grouchy',
    title: 'Right Wing & Reserve Cav.',
    faction: 'france',
    imageUrl: '/assets/portraits/grouchy.jpg',
    variants: [
      { id: 'standard', label: 'Standard Portrait', imageUrl: '/assets/portraits/grouchy.jpg' },
      { id: 'rouillard', label: 'Rouillard Portrait', imageUrl: '/assets/portraits/grouchy_alt.jpg' },
    ],
    initials: 'EG',
    monogramBg: '#142663',
  },
  {
    id: 'derlon',
    name: "d'Erlon",
    title: 'I French Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/derlon.jpg',
    initials: 'DE',
    monogramBg: '#102054',
  },
  {
    id: 'reille',
    name: 'Reille',
    title: 'II French Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/reille.jpg',
    initials: 'HR',
    monogramBg: '#102054',
  },
  {
    id: 'durutte',
    name: 'General Durutte',
    title: '4th Division (I Corps)',
    faction: 'france',
    imageUrl: '/assets/portraits/durutte.jpg',
    initials: 'PD',
    monogramBg: '#102054',
  },
  {
    id: 'vandamme',
    name: 'Vandamme',
    title: 'III French Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/vandamme.jpg',
    initials: 'DV',
    monogramBg: '#102054',
  },
  {
    id: 'gerard',
    name: 'General Gérard',
    title: 'IV French Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/gerard.jpg',
    initials: 'MG',
    monogramBg: '#102054',
  },
  {
    id: 'girard',
    name: 'General Girard',
    title: '7th Division (II Corps)',
    faction: 'france',
    imageUrl: '/assets/portraits/girard.jpg',
    initials: 'JG',
    monogramBg: '#122258',
  },
  {
    id: 'jerome',
    name: 'Jérôme Bonaparte',
    title: '6th Division (II Corps)',
    faction: 'france',
    imageUrl: '/assets/aistudio/image_5235f8e1.png',
    variants: [
      { id: 'westphalia', label: 'King of Westphalia', imageUrl: '/assets/aistudio/image_5235f8e1.png' },
      { id: 'classic', label: 'Imperial Portrait', imageUrl: '/assets/portraits/jerome.jpg' },
    ],
    initials: 'JB',
    monogramBg: '#122258',
  },
  {
    id: 'foy',
    name: 'General Foy',
    title: '9th Division (II Corps)',
    faction: 'france',
    imageUrl: '/assets/portraits/foy.jpg',
    initials: 'MF',
    monogramBg: '#122258',
  },
  {
    id: 'bachelu',
    name: 'General Bachelu',
    title: '5th Division (II Corps)',
    faction: 'france',
    imageUrl: '/assets/portraits/bachelu.jpg',
    initials: 'GB',
    monogramBg: '#122258',
  },
  {
    id: 'pire',
    name: 'General Piré',
    title: '2nd Cavalry Div (II Corps)',
    faction: 'france',
    imageUrl: '/assets/portraits/pire.jpg',
    initials: 'HP',
    monogramBg: '#122258',
  },
  {
    id: 'lobau',
    name: 'Comte de Lobau',
    title: 'VI French Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/lobau.jpg',
    initials: 'GL',
    monogramBg: '#102054',
  },
  {
    id: 'friant',
    name: 'General Friant',
    title: 'Old Guard Division',
    faction: 'france',
    imageUrl: '/assets/portraits/friant.jpg',
    initials: 'LF',
    monogramBg: '#102054',
  },
  {
    id: 'duhesme',
    name: 'General Duhesme',
    title: 'Young Guard Division',
    faction: 'france',
    imageUrl: '/assets/portraits/duhesme.jpg',
    initials: 'GD',
    monogramBg: '#102054',
  },
  {
    id: 'lefebvre',
    name: 'Lefebvre-Desnouettes',
    title: 'Guard Light Cavalry',
    faction: 'france',
    imageUrl: '/assets/portraits/lefebvre.jpg',
    initials: 'LD',
    monogramBg: '#102054',
  },
  {
    id: 'kellermann',
    name: 'Kellermann',
    title: 'III Cavalry Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/kellermann.jpg',
    initials: 'FK',
    monogramBg: '#102054',
  },
  {
    id: 'pajol',
    name: 'General Pajol',
    title: 'I Cavalry Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/pajol.jpg',
    initials: 'CP',
    monogramBg: '#102054',
  },
  {
    id: 'exelmans',
    name: 'General Exelmans',
    title: 'II Cavalry Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/exelmans.jpg',
    initials: 'RE',
    monogramBg: '#102054',
  },
  {
    id: 'uxbridge',
    name: 'Lord Uxbridge',
    title: 'Allied Cavalry Corps',
    faction: 'britain',
    imageUrl: '/assets/portraits/uxbridge.jpg',
    variants: [
      { id: 'uxbridge', label: 'Earl of Uxbridge (1815)', imageUrl: '/assets/portraits/uxbridge.jpg' },
      { id: 'anglesey', label: 'Marquess of Anglesey', imageUrl: '/assets/portraits/uxbridge_alt.jpg' },
    ],
    initials: 'HP',
    monogramBg: '#66151c',
  },
  {
    id: 'orange',
    name: 'Prince of Orange',
    title: 'I Allied Corps',
    faction: 'allied',
    imageUrl: '/assets/portraits/orange.jpg',
    initials: 'WO',
    monogramBg: '#6b3309',
  },
  {
    id: 'perponcher',
    name: 'Perponcher',
    title: '2nd Dutch-Belgian Div',
    faction: 'allied',
    imageUrl: '/assets/portraits/perponcher.jpg',
    initials: 'HP',
    monogramBg: '#6b3309',
  },
  {
    id: 'hill',
    name: 'Lord Hill',
    title: 'II Allied Corps',
    faction: 'britain',
    imageUrl: '/assets/portraits/hill.jpg',
    initials: 'RH',
    monogramBg: '#5c1117',
  },
  {
    id: 'picton',
    name: 'Sir Thomas Picton',
    title: '5th British Division',
    faction: 'britain',
    imageUrl: '/assets/portraits/picton.jpg',
    initials: 'TP',
    monogramBg: '#5c1117',
  },
  {
    id: 'alten',
    name: 'Sir Charles Alten',
    title: '3rd British Division',
    faction: 'britain',
    imageUrl: '/assets/portraits/alten.jpg',
    initials: 'CA',
    monogramBg: '#5c1117',
  },
  {
    id: 'cooke',
    name: 'Sir George Cooke',
    title: '1st Guards Division',
    faction: 'britain',
    imageUrl: '/assets/portraits/cooke.jpg',
    initials: 'GC',
    monogramBg: '#5c1117',
  },
  {
    id: 'chasse',
    name: 'General Chassé',
    title: '3rd Dutch-Belgian Div',
    faction: 'allied',
    imageUrl: '/assets/portraits/chasse.jpg',
    initials: 'DC',
    monogramBg: '#6b3309',
  },
  {
    id: 'brunswick',
    name: 'Duke of Brunswick',
    title: 'Brunswick Corps',
    faction: 'brunswick',
    imageUrl: '/assets/portraits/brunswick.jpg',
    initials: 'FB',
    monogramBg: '#1f2634',
  },
  {
    id: 'gneisenau',
    name: 'von Gneisenau',
    title: 'Prussian Chief of Staff',
    faction: 'prussia',
    imageUrl: '/assets/portraits/gneisenau.jpg',
    initials: 'AG',
    monogramBg: '#1b2330',
  },
  {
    id: 'zieten',
    name: 'von Zieten',
    title: 'I Prussian Corps',
    faction: 'prussia',
    imageUrl: '/assets/portraits/zieten.jpg',
    initials: 'HZ',
    monogramBg: '#1b2330',
  },
  {
    id: 'pirch',
    name: 'von Pirch I',
    title: 'II Prussian Corps',
    faction: 'prussia',
    imageUrl: '/assets/portraits/pirch.png',
    initials: 'GP',
    monogramBg: '#1b2330',
  },
  {
    id: 'thielmann',
    name: 'von Thielmann',
    title: 'III Prussian Corps',
    faction: 'prussia',
    imageUrl: '/assets/portraits/thielmann.jpg',
    initials: 'JT',
    monogramBg: '#1b2330',
  },
  {
    id: 'bulow',
    name: 'von Bülow',
    title: 'IV Prussian Corps',
    faction: 'prussia',
    imageUrl: '/assets/portraits/bulow.jpg',
    initials: 'FB',
    monogramBg: '#1d2633',
  },
];

export function isCavalryType(type: UnitType): boolean {
  return (
    type === 'cavalry' ||
    type === 'light_cavalry' ||
    type === 'heavy_cavalry' ||
    type === 'lancers'
  );
}

/**
 * Only dragoons may fire carbines/muskets on horseback.
 * Regular `cavalry` (medium cavalry) or any cavalry unit explicitly named as Dragoons qualifies.
 * Light cavalry, heavy cavalry (cuirassiers/carabiniers), and lancers never shoot.
 */
export function isDragoonUnit(u: { type: UnitType; name?: string }): boolean {
  if (!isCavalryType(u.type)) return false;
  if (u.type === 'cavalry') return true;
  return /dragoon/i.test(u.name ?? '');
}

export function getDefaultStrength(
  type: UnitType,
  scale: UnitScale
): { strength: number; guns?: number } {
  const mult: Record<UnitScale, number> = {
    battalion: 0.18,
    brigade: 0.55,
    division: 1,
    corps: 2.2,
  };
  const m = mult[scale];
  switch (type) {
    case 'infantry':
      return { strength: Math.round(3200 * m) };
    case 'guard':
      return { strength: Math.round(2400 * m) };
    case 'light_cavalry':
      return { strength: Math.round(1200 * m) };
    case 'cavalry':
      return { strength: Math.round(1400 * m) };
    case 'heavy_cavalry':
      return { strength: Math.round(1350 * m) };
    case 'lancers':
      return { strength: Math.round(1150 * m) };
    case 'skirmisher':
      return { strength: Math.round(900 * m) };
    case 'artillery': {
      const guns =
        scale === 'battalion' ? 4 : scale === 'brigade' ? 6 : scale === 'division' ? 8 : 12;
      return { strength: guns * 20, guns };
    }
    case 'hq':
      return { strength: 250 };
  }
}
