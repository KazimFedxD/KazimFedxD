/**
 * core.mjs - shared building blocks for the profile cards.
 *
 * Palette, XML helpers, the base64 font subset, simple-icons lookup,
 * the photo to pixel-grid conversion and the 5x7 pixel font all live here.
 */
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';

const HERE = dirname(fileURLToPath(import.meta.url));

/* ------------------------------------------------------------------ theme */

// The palette is Kazim's own: the violet and phosphor green from
// fedxd.net (app/globals.css and the machine theme), not a generic red.
export const THEME = {
  light: {
    mode: 'light',
    card: '#FAF8FE',
    border: '#E2DDF3',
    text: '#1B1626',
    sub: '#6F6789',
    accent: '#6D4BD6',
    accent2: '#4B31A8',
    glow: '#A78BFA',
    signal: '#0E7A4E',
    signalBright: '#4FD69B',
    shades: ['#EFEAFB', '#D6CDF9', '#B3A2F5', '#3FAE7C', '#0E7A4E'],
    photoShades: ['#EFEAFB', '#D6CDF9', '#B3A2F5', '#8F74F2', '#5B3AC0'],
    shadow: 'rgba(27,22,38,0.10)',
  },
  dark: {
    mode: 'dark',
    card: '#100C1D',
    border: '#2C2547',
    text: '#F2EFFB',
    sub: '#A69EC2',
    accent: '#A78BFA',
    accent2: '#7C5CF0',
    glow: '#C4B5FD',
    signal: '#3CF28A',
    signalBright: '#3CF28A',
    shades: ['#191531', '#2E2559', '#4B3A92', '#1F8A5C', '#3CF28A'],
    photoShades: ['#191531', '#2E2559', '#4B3A92', '#6D52C8', '#A78BFA'],
    shadow: 'rgba(0,0,0,0.45)',
  },
};

/** Level 0..4 for a contribution count, matching the GitHub quartiles. */
export function level(count) {
  if (!count) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

/* ------------------------------------------------------------ xml helpers */

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function rect(x, y, w, h, fill, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
}

export function roundRect(x, y, w, h, r, fill, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
}

export function text(x, y, value, opts = {}) {
  const {
    size = 14,
    fill = '#000',
    weight = 400,
    anchor = 'start',
    family = 'JBMono',
    extra = '',
    opacity,
  } = opts;
  const op = opacity === undefined ? '' : ` opacity="${opacity}"`;
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${op} ${extra}>${esc(value)}</text>`;
}

/** 12800 -> "12.8k" */
export function fmt(n) {
  if (n === null || n === undefined) return '0';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}m`;
  if (n >= 10000) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

/* ------------------------------------------------------------------- font */

const FONT_REGULAR = resolve(HERE, '../assets/JetBrainsMono-Regular.ttf');
const FONT_BOLD = resolve(HERE, '../assets/JetBrainsMono-Bold.ttf');

let regularBuffer = null;
let boldBuffer = null;

async function fontBuffer(weight) {
  if (weight >= 600) {
    if (!boldBuffer) boldBuffer = await readFile(FONT_BOLD);
    return boldBuffer;
  }
  if (!regularBuffer) regularBuffer = await readFile(FONT_REGULAR);
  return regularBuffer;
}

const fontCache = new Map();

/**
 * A base64 @font-face that only contains the characters the card uses.
 * @param {string} text every glyph the card can show
 * @param {number} weight 400 or 700
 */
export async function fontFace(text, weight = 400) {
  const chars = [...new Set((text || ' ').split(''))].sort().join('');
  const key = `${weight}:${chars}`;
  if (fontCache.has(key)) return fontCache.get(key);
  const buffer = await fontBuffer(weight);
  const out = await subsetFont(buffer, chars, { targetFormat: 'woff2' });
  const css = `@font-face{font-family:'JBMono';src:url(data:font/woff2;base64,${out.toString('base64')}) format('woff2');font-weight:${weight};font-style:normal;font-display:block;}`;
  fontCache.set(key, css);
  return css;
}

/* ------------------------------------------------------------------ icons */

const iconIndex = new Map();
for (const value of Object.values(simpleIcons)) {
  if (value && typeof value === 'object' && value.slug && value.path) {
    iconIndex.set(value.slug.toLowerCase(), value);
  }
}

/**
 * Look a logo up in simple-icons.
 * @returns {{path:string,hex:string,title:string}|null}
 */
export function lookupIcon(slug) {
  if (!slug) return null;
  const key = String(slug).toLowerCase().replace(/^si/, '');
  return iconIndex.get(key) || null;
}

/**
 * Draw a logo inside a 24x24 box, scaled to fit size.
 */
export function iconMarkup(slug, x, y, size, color) {
  const icon = lookupIcon(slug);
  if (!icon) return fallbackIcon(slug, x, y, size, color);
  const scale = size / 24;
  const fill = color || `#${icon.hex}`;
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}"><path d="${icon.path}"/></g>`;
}

/** Simple line icons for anything simple-icons does not carry. */
export function fallbackIcon(slug, x, y, size, color) {
  const stroke = color || '#7A5E5A';
  const s = size / 24;
  const g = (body) =>
    `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
  const name = String(slug || '').toLowerCase();
  if (name.includes('mail') || name.includes('email')) {
    return g('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M3 7l9 6.5L21 7"/>');
  }
  if (name.includes('link')) {
    return g('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.5-1.5"/>');
  }
  if (name.includes('location') || name.includes('pin')) {
    return g('<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>');
  }
  if (name.includes('calendar')) {
    return g('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3.5v3M16 3.5v3"/>');
  }
  if (name.includes('star')) {
    return g('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>');
  }
  if (name.includes('branch')) {
    return g('<circle cx="6.5" cy="5.5" r="2.2"/><circle cx="6.5" cy="18.5" r="2.2"/><circle cx="17.5" cy="5.5" r="2.2"/><path d="M6.5 7.7v8.6M17.5 7.7c0 4-3 4.6-6 5.2"/>');
  }
  return g('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 12h8"/>');
}

/* ------------------------------------------------------------------ photo */

/**
 * Read the photo and return a size x size grid of luminance values (0..255).
 * focus: { x, y, size } where x/y are 0..1 points and size is the crop
 * side as a fraction of the shortest edge.
 */
export async function photoGrid(file, focus = {}, size = 40) {
  const meta = await sharp(file).metadata();
  const w = meta.width;
  const h = meta.height;
  const fraction = focus.size ?? 0.5;
  const side = Math.max(16, Math.round(Math.min(w, h) * fraction));
  const left = Math.max(0, Math.min(w - side, Math.round(focus.x * w - side / 2)));
  const top = Math.max(0, Math.min(h - side, Math.round(focus.y * h - side / 2)));
  const { data } = await sharp(file)
    .extract({ left, top, width: side, height: side })
    .resize(size, size, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { pixels: data, width: size, height: size };
}

/* ------------------------------------------------------------ pixel font */

export const GLYPH_W = 5;
export const GLYPH_H = 7;

const RAW = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['#..#.', '#..#.', '#..#.', '#####', '...#.', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#...#', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '#...#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.###.'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  "'": ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '%': ['##..#', '##.#.', '..#..', '.#...', '#..##', '..###', '.....'],
  '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
  '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '|': ['..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};

export const GLYPHS = RAW;

/**
 * Lay a string out on the 5x7 grid.
 * @returns {Array<{x:number,y:number,on:boolean}>}
 */
export function pixelText(value) {
  const cells = [];
  let cursor = 0;
  for (const raw of String(value).toUpperCase()) {
    const glyph = RAW[raw] || RAW[' '];
    for (let row = 0; row < GLYPH_H; row += 1) {
      for (let col = 0; col < GLYPH_W; col += 1) {
        cells.push({ x: cursor + col, y: row, on: glyph[row][col] === '#' });
      }
    }
    cursor += GLYPH_W + 1;
  }
  return cells;
}

export function pixelWidth(value) {
  const n = String(value).length;
  return n === 0 ? 0 : n * GLYPH_W + (n - 1);
}

/* ----------------------------------------------------------------- sample */

/** Deterministic sample data so a card never shows an empty number. */
export function sampleData() {
  const days = [];
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 364);
  let seed = 20241215;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 371; i += 1) {
    const d = new Date(start.getTime() + i * 86400000);
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const count = rand() < (weekend ? 0.35 : 0.72) ? Math.floor(rand() * 9) + 1 : 0;
    days.push({
      date: d.toISOString().slice(0, 10),
      contributionCount: count,
      contributionLevel: ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'][level(count)],
    });
  }
  return {
    fetchedAt: null,
    sample: true,
    user: {
      login: 'KazimFedxD',
      name: 'Kazim Abbas',
      bio: 'Backend engineer building real-time systems, AI tools and cinematic web apps',
      location: 'Karachi, Pakistan',
      url: 'https://github.com/KazimFedxD',
      websiteUrl: 'https://fedxd.net',
      email: 'abbaskazim135@gmail.com',
      createdAt: '2023-06-27T16:39:44Z',
      followers: 3,
    },
    totals: {
      commits: 158,
      pullRequests: 2,
      issues: 1,
      reviews: 0,
      repos: 21,
      publicRepos: 23,
      stars: 8,
      contributions: 644,
    },
    contributions: { total: 644, days },
    streak: {
      current: 6,
      currentStart: days[days.length - 6].date,
      currentEnd: days[days.length - 1].date,
      longest: 21,
      longestStart: days[120].date,
      longestEnd: days[140].date,
      longestDays: days.slice(120, 141).map((d) => d.date),
      activeDays: days.filter((d) => d.contributionCount > 0).length,
    },
    languages: [
      { name: 'Python', bytes: 812340, percent: 58.2, color: '#3572A5' },
      { name: 'JavaScript', bytes: 231400, percent: 16.6, color: '#f1e05a' },
      { name: 'Java', bytes: 148900, percent: 10.7, color: '#b07219' },
      { name: 'C#', bytes: 91200, percent: 6.5, color: '#178600' },
      { name: 'HTML', bytes: 62100, percent: 4.5, color: '#e34c26' },
      { name: 'CSS', bytes: 41200, percent: 3.0, color: '#563d7c' },
      { name: 'Shell', bytes: 15300, percent: 1.1, color: '#89e051' },
    ],
    repos: [],
    recent: { pullRequests: [], issues: [] },
  };
}
