// Klokkedeler hun kan samle: urskiver, visere, tallstiler og fargetemaer.
// Ren data og regler, ingen DOM, så alt kan testes med node.
import { starsOf } from './game.js';

export const CATEGORIES = [
  { id: 'face', name: 'Urskiver', single: 'urskive' },
  { id: 'hands', name: 'Visere', single: 'viserstil' },
  { id: 'numerals', name: 'Tall', single: 'tallstil' },
  { id: 'theme', name: 'Farger', single: 'fargetema' },
];

export const RARITY = {
  vanlig: { name: 'Vanlig', order: 0 },
  sjelden: { name: 'Sjelden', order: 1 },
  episk: { name: 'Episk', order: 2 },
};

// source: default | pack (fra pakker på et nivå) | level (fullfør nivået) | streak | days | total
export const PARTS = [
  // Urskiver
  { id: 'minimal', category: 'face', name: 'Minimal', rarity: 'vanlig', source: { type: 'default' } },
  { id: 'papir', category: 'face', name: 'Papir', rarity: 'vanlig', source: { type: 'pack', level: 1 } },
  { id: 'retro', category: 'face', name: 'Retro', rarity: 'vanlig', source: { type: 'pack', level: 2 } },
  { id: 'sport', category: 'face', name: 'Sport', rarity: 'vanlig', source: { type: 'pack', level: 3 } },
  { id: 'karbon', category: 'face', name: 'Karbon', rarity: 'vanlig', source: { type: 'pack', level: 5 } },
  { id: 'marmor', category: 'face', name: 'Marmor', rarity: 'sjelden', source: { type: 'level', level: 3 } },
  { id: 'neon', category: 'face', name: 'Neon', rarity: 'episk', source: { type: 'level', level: 4 } },
  { id: 'galakse', category: 'face', name: 'Galakse', rarity: 'episk', source: { type: 'level', level: 5 } },
  { id: 'midnatt', category: 'face', name: 'Nordlys', rarity: 'sjelden', source: { type: 'streak', count: 10 } },
  { id: 'gull', category: 'face', name: 'Gull', rarity: 'episk', source: { type: 'days', count: 7 } },
  { id: 'skifer', category: 'face', name: 'Krystall', rarity: 'vanlig', source: { type: 'pack', level: 6 } },
  { id: 'pastell', category: 'face', name: 'Pastell', rarity: 'vanlig', source: { type: 'pack', level: 8 } },
  { id: 'arkade', category: 'face', name: 'Arkade', rarity: 'sjelden', source: { type: 'arcade', game: 'jag', count: 10, text: '10 klokker i Tidsjag' } },
  { id: 'hvelv', category: 'face', name: 'Hvelv', rarity: 'sjelden', source: { type: 'arcade', game: 'hvelv', count: 10, text: '10 låser på rad i Hvelvet' } },
  { id: 'kronograf', category: 'face', name: 'Kronograf', rarity: 'episk', source: { type: 'level', level: 6 } },

  // Visere
  { id: 'klassisk', category: 'hands', name: 'Klassisk', rarity: 'vanlig', source: { type: 'default' } },
  { id: 'slank', category: 'hands', name: 'Slanke', rarity: 'vanlig', source: { type: 'pack', level: 1 } },
  { id: 'blokk', category: 'hands', name: 'Blokk', rarity: 'vanlig', source: { type: 'pack', level: 2 } },
  { id: 'prikk', category: 'hands', name: 'Prikk', rarity: 'vanlig', source: { type: 'pack', level: 3 } },
  { id: 'pil', category: 'hands', name: 'Pil', rarity: 'sjelden', source: { type: 'level', level: 2 } },
  { id: 'glod', category: 'hands', name: 'Glød', rarity: 'episk', source: { type: 'streak', count: 20 } },
  { id: 'lyn', category: 'hands', name: 'Lyn', rarity: 'episk', source: { type: 'stars', count: 24 } },
  { id: 'diamant', category: 'hands', name: 'Diamant', rarity: 'vanlig', source: { type: 'pack', level: 7 } },

  // Tall
  { id: 'arabiske', category: 'numerals', name: 'Vanlige tall', rarity: 'vanlig', source: { type: 'default' } },
  { id: 'streker', category: 'numerals', name: 'Bare streker', rarity: 'vanlig', source: { type: 'pack', level: 1 } },
  { id: 'fire', category: 'numerals', name: '12, 3, 6, 9', rarity: 'vanlig', source: { type: 'pack', level: 2 } },
  { id: 'store', category: 'numerals', name: 'Store tall', rarity: 'vanlig', source: { type: 'pack', level: 4 } },
  { id: 'romerske', category: 'numerals', name: 'Romertall', rarity: 'sjelden', source: { type: 'level', level: 1 } },
  { id: 'digitale', category: 'numerals', name: 'Digitale tall', rarity: 'sjelden', source: { type: 'level', level: 7 } },

  // Fargetemaer (viserfargene, også i forklaringstekstene)
  { id: 'standard', category: 'theme', name: 'Standard', rarity: 'vanlig', source: { type: 'default' } },
  { id: 'is', category: 'theme', name: 'Is', rarity: 'vanlig', source: { type: 'pack', level: 1 } },
  { id: 'skog', category: 'theme', name: 'Skog', rarity: 'vanlig', source: { type: 'pack', level: 2 } },
  { id: 'solnedgang', category: 'theme', name: 'Solnedgang', rarity: 'vanlig', source: { type: 'pack', level: 3 } },
  { id: 'godteri', category: 'theme', name: 'Godteri', rarity: 'vanlig', source: { type: 'pack', level: 4 } },
  { id: 'monokrom', category: 'theme', name: 'Monokrom', rarity: 'vanlig', source: { type: 'pack', level: 5 } },
  { id: 'lava', category: 'theme', name: 'Lava', rarity: 'sjelden', source: { type: 'days', count: 3 } },
  { id: 'aurora', category: 'theme', name: 'Aurora', rarity: 'sjelden', source: { type: 'total', count: 100 } },
  { id: 'memo', category: 'theme', name: 'Konfetti', rarity: 'sjelden', source: { type: 'arcade', game: 'par', count: 14, low: true, text: 'Klokkepar på 14 trekk' } },
  { id: 'hav', category: 'theme', name: 'Hav', rarity: 'vanlig', source: { type: 'pack', level: 6 } },
  { id: 'sorbet', category: 'theme', name: 'Sorbet', rarity: 'vanlig', source: { type: 'pack', level: 7 } },
  { id: 'regnbue', category: 'theme', name: 'Regnbue', rarity: 'episk', source: { type: 'level', level: 8 } },
];

export const partById = (id) => PARTS.find((part) => part.id === id);
export const DEFAULT_DESIGN = Object.fromEntries(PARTS.filter((p) => p.source.type === 'default').map((p) => [p.category, p.id]));

/** Kort tekst om hvordan en del låses opp, vist på tomme plasser i samlingen. */
export function howToGet(part) {
  const { source } = part;
  switch (source.type) {
    case 'default':
      return 'Har du fra start';
    case 'pack':
      return `Pakke fra nivå ${source.level}`;
    case 'level':
      return `Fullfør nivå ${source.level}`;
    case 'streak':
      return `${source.count} riktige på rad`;
    case 'days':
      return `Øv ${source.count} ulike dager`;
    case 'total':
      return `${source.count} riktige til sammen`;
    case 'stars':
      return `Alle ${source.count} stjernene`;
    case 'arcade':
      return source.text;
    default:
      return '';
  }
}

/** Alle deler hun har gjort seg fortjent til uten pakke: nivåer og innsats. */
export function earnedParts(state) {
  const { stats, levels, arcade = {} } = state;
  return PARTS.filter(({ source }) => {
    if (source.type === 'level') return Boolean(levels[source.level]?.passed);
    if (source.type === 'streak') return stats.bestStreak >= source.count;
    if (source.type === 'days') return stats.days.length >= source.count;
    if (source.type === 'total') return stats.correct >= source.count;
    if (source.type === 'stars') return Object.values(levels).reduce((sum, level) => sum + starsOf(level), 0) >= source.count;
    if (source.type === 'arcade') {
      const best = arcade[source.game];
      return best !== undefined && (source.low ? best <= source.count : best >= source.count);
    }
    return false;
  }).map((part) => part.id);
}

export const MIN_PACK_SCORE = 3;

/**
 * Pakken etter en runde: en tilfeldig vanlig del fra nivået hun spilte eller lavere.
 * Repeterer hun et lett nivå, går de delene tomme, og de nye finnes bare på neste nivå.
 */
export function packPool(owned, level) {
  return PARTS.filter((part) => part.source.type === 'pack' && part.source.level <= level && !owned.includes(part.id));
}

export function pickPack(owned, level, score, rng = Math.random) {
  if (score < MIN_PACK_SCORE) return null;
  const pool = packPool(owned, level);
  if (!pool.length) return null;
  // Deler fra akkurat dette nivået først, så nye nivåer føles nye.
  const fresh = pool.filter((part) => part.source.level === level);
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(rng() * from.length)].id;
}

// --- Utseende: hvordan hver del tegnes ---

const SERIF = 'Georgia, "Times New Roman", serif';
const HANDWRITTEN = '"Chalkboard SE", "Noteworthy", "Comic Sans MS", cursive';
const PIXEL = 'ui-monospace, "SF Mono", Menlo, monospace';
const CONDENSED = '"Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif';

/**
 * light: lys urskive, så viserne trenger mørkere farger.
 * rim: formen på klokka og art: motivet, begge fra face-art.js.
 */
export const FACES = {
  minimal: { fill: '#15181e', ring: '#2b313b', tick: '#4a525f', tickMajor: '#c4cad3', number: '#f2f4f7', cap: '#f2f4f7' },
  papir: { light: true, rim: 'hand', art: 'papir', fill: '#fdfbf3', ring: '#2f5fb3', tick: '#8aa6cf', tickMajor: '#2f5fb3', number: '#1f3f86', cap: '#1f3f86', font: HANDWRITTEN, weight: 700 },
  retro: { light: true, rim: 'square', art: 'retro', fill: '#f4e6c6', ring: '#4a2411', tick: '#a9793f', tickMajor: '#5a2c14', number: '#4a2411', cap: '#5a2c14', font: SERIF },
  sport: { rim: 'circle', art: 'sport', fill: '#10244f', fill2: '#0a1530', ring: '#f4f6f8', tick: '#8ea3cc', tickMajor: '#ffffff', number: '#ffffff', cap: '#ffffff', font: CONDENSED },
  karbon: { rim: 'dodecagon', art: 'karbon', fill: '#1a1d21', ring: '#0c0d0f', tick: '#8a8f96', tickMajor: '#ffd60a', number: '#ffd60a', cap: '#ffd60a', font: CONDENSED },
  marmor: { light: true, rim: 'circle', art: 'marmor', fill: '#fbfaf7', fill2: '#e9e5de', ring: '#c79a2b', tick: '#a39c91', tickMajor: '#3d3a35', number: '#2d2a26', cap: '#c79a2b', font: SERIF },
  neon: { rim: 'circle', art: 'neon', fill: '#12061f', ring: '#ff3df2', glow: true, tick: '#8a4fb0', tickMajor: '#5ef3ff', number: '#8ff7ff', cap: '#ff3df2' },
  galakse: { rim: 'circle', art: 'galakse', fill: '#2b1668', fill2: '#07031a', ring: '#a08bff', tick: '#8374c9', tickMajor: '#efeaff', number: '#ffffff', cap: '#ffd9f6' },
  midnatt: { rim: 'circle', art: 'midnatt', fill: '#13264d', fill2: '#070d1f', ring: '#36f1a3', tick: '#5f7fb5', tickMajor: '#d8f7ea', number: '#ffffff', cap: '#36f1a3' },
  skifer: { rim: 'octagon', art: 'skifer', fill: '#123a5c', ring: '#9be7f7', tick: '#8fc7dc', tickMajor: '#ffffff', number: '#ffffff', cap: '#c8f5ff' },
  pastell: { light: true, rim: 'scallop', art: 'pastell', fill: '#ff9fc0', ring: '#ffffff', tick: '#a06fa0', tickMajor: '#4a2f6b', number: '#3d2560', cap: '#4a2f6b' },
  arkade: { rim: 'pixel', art: 'arkade', fill: '#160a36', ring: '#0a0418', tick: '#7a62c9', tickMajor: '#5ef3ff', number: '#ffe14d', cap: '#ff4fa3', font: PIXEL },
  hvelv: { rim: 'gear', art: 'hvelv', fill: '#46515c', fill2: '#262d34', ring: '#d3dce6', tick: '#98a4b1', tickMajor: '#ffffff', number: '#ffffff', cap: '#c8f560', font: CONDENSED },
  kronograf: { rim: 'circle', art: 'kronograf', fill: '#14171c', fill2: '#050607', ring: '#c9ced6', tick: '#5b636e', tickMajor: '#ffffff', number: '#ffffff', cap: '#ff5d73', font: CONDENSED },
  gull: { rim: 'sun', art: 'gull', fill: '#1d1608', ring: '#ffd35a', tick: '#a98832', tickMajor: '#ffe28a', number: '#ffe28a', cap: '#ffd35a', font: SERIF },
};

/** Viserfarger på mørk og lys urskive. */
export const THEMES = {
  standard: { dark: { hour: '#ffb547', minute: '#62d6ff', second: '#ff5d73' }, light: { hour: '#d77a00', minute: '#0878b8', second: '#d62d4a' } },
  is: { dark: { hour: '#d6f6ff', minute: '#5b8cff', second: '#7ef0d8' }, light: { hour: '#1f3f73', minute: '#3d6ee8', second: '#0f9e84' } },
  skog: { dark: { hour: '#c9e265', minute: '#3fbf7f', second: '#f2c14e' }, light: { hour: '#5e7a12', minute: '#18804c', second: '#c47f00' } },
  solnedgang: { dark: { hour: '#ffcf5c', minute: '#ff7a59', second: '#c86bfa' }, light: { hour: '#c98500', minute: '#d9472a', second: '#8c2fc4' } },
  godteri: { dark: { hour: '#ff8fc7', minute: '#7ee6ff', second: '#fff275' }, light: { hour: '#d6338a', minute: '#1594b8', second: '#b39b00' } },
  monokrom: { dark: { hour: '#f2f4f7', minute: '#9aa3ae', second: '#ff5d73' }, light: { hour: '#1d2025', minute: '#6b7480', second: '#d62d4a' } },
  lava: { dark: { hour: '#ff6a3d', minute: '#ffd23f', second: '#ff2e63' }, light: { hour: '#c73e12', minute: '#b88a00', second: '#c4103f' } },
  memo: { dark: { hour: '#ff7ac6', minute: '#ffe14d', second: '#5ef3ff' }, light: { hour: '#c21f85', minute: '#a07800', second: '#0b8fb3' } },
  hav: { dark: { hour: '#4fd1c5', minute: '#5b9dff', second: '#ffd166' }, light: { hour: '#0f8a7e', minute: '#1f5fd1', second: '#b8860b' } },
  sorbet: { dark: { hour: '#ffb3c7', minute: '#b5f5a8', second: '#ffe08a' }, light: { hour: '#d6457a', minute: '#3f9a2e', second: '#b88a00' } },
  regnbue: { dark: { hour: '#ff6b9a', minute: '#5cc8ff', second: '#ffe066' }, light: { hour: '#d6336c', minute: '#1c7ed6', second: '#c99a00' } },
  aurora: { dark: { hour: '#7cffb2', minute: '#b58cff', second: '#5ce1ff' }, light: { hour: '#0f9150', minute: '#6b3fd1', second: '#0b8fb3' } },
};

/** Gjør del-id-er om til farger og former klokka kan tegne. */
export function resolveDesign(ids = {}) {
  const design = { ...DEFAULT_DESIGN, ...ids };
  const face = FACES[design.face] ?? FACES.minimal;
  const theme = THEMES[design.theme] ?? THEMES.standard;
  return {
    ids: design,
    face,
    hands: design.hands,
    numerals: design.numerals,
    colors: face.light ? theme.light : theme.dark,
    textColors: theme.dark,
  };
}
