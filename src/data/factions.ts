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
  brunswick: '/assets/aistudio/image_c543d003.png',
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
    initials: 'NB',
    monogramBg: '#122258',
  },
  {
    id: 'wellington',
    name: 'Wellington',
    title: 'Duke of Wellington',
    faction: 'britain',
    imageUrl: '/assets/portraits/wellington.jpg',
    initials: 'AW',
    monogramBg: '#5b1218',
  },
  {
    id: 'blucher',
    name: 'Blücher',
    title: 'Field Marshal',
    faction: 'prussia',
    imageUrl: '/assets/portraits/blucher.jpg',
    initials: 'GB',
    monogramBg: '#19202b',
  },
  {
    id: 'ney',
    name: 'Marshal Ney',
    title: 'Left & Center Wing',
    faction: 'france',
    imageUrl: '/assets/portraits/ney.jpg',
    initials: 'MN',
    monogramBg: '#152766',
  },
  {
    id: 'uxbridge',
    name: 'Lord Uxbridge',
    title: 'Allied Cavalry',
    faction: 'britain',
    imageUrl: '/assets/portraits/uxbridge.jpg',
    initials: 'HP',
    monogramBg: '#66151c',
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
    id: 'kellermann',
    name: 'Kellermann',
    title: 'III Cavalry Corps',
    faction: 'france',
    imageUrl: '/assets/portraits/kellermann.jpg',
    initials: 'FK',
    monogramBg: '#102054',
  },
  {
    id: 'picton',
    name: 'Picton',
    title: '5th Division',
    faction: 'britain',
    imageUrl: '/assets/portraits/picton.jpg',
    initials: 'TP',
    monogramBg: '#5c1117',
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
    id: 'hill',
    name: 'Lord Hill',
    title: 'II Allied Corps',
    faction: 'britain',
    imageUrl: '/assets/portraits/hill.jpg',
    initials: 'RH',
    monogramBg: '#5c1117',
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
];

export function getDefaultStrength(
  type: UnitType,
  scale: UnitScale
): { strength: number; guns?: number } {
  const mult: Record<UnitScale, number> = {
    battalion: 0.25,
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
    case 'cavalry':
      return { strength: Math.round(1400 * m) };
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
