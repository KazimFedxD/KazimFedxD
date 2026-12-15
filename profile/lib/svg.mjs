/**
 * svg.mjs - the card shell: shared CSS, animations and layout helpers.
 */
import { THEME, esc, fontFace } from './core.mjs';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(value) {
  return value.replace(/&(amp|lt|gt|quot|apos);/g, (m, key) => ENTITIES[key]);
}

/** Pull every character that a card can show out of its own markup. */
export function extractText(markup) {
  const out = new Set();
  const re = /<text\b[^>]*>([\s\S]*?)<\/text>/g;
  let match = re.exec(markup);
  while (match) {
    for (const ch of decode(match[1])) out.add(ch);
    match = re.exec(markup);
  }
  out.add(' ');
  return [...out].sort().join('');
}

/**
 * The animation set every card shares.
 * The static state of each element is the finished card, so when the
 * animation is off (or reduced motion is on) the card still reads right.
 */
export function baseCss({ font, duration, extra = '' }) {
  return `${font}
text { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, monospace; }
@keyframes pop {
  0%   { opacity: 0; transform: scale(.25); }
  2%   { opacity: 1; transform: scale(1.12); }
  4.5% { opacity: 1; transform: scale(1); }
  78%  { opacity: 1; transform: scale(1); }
  86%  { opacity: 0; transform: scale(.6); }
  100% { opacity: 0; transform: scale(.25); }
}
@keyframes flip {
  0%   { opacity: 0; transform: perspective(700px) rotateY(-92deg); }
  4%   { opacity: 1; }
  11%  { opacity: 1; transform: perspective(700px) rotateY(0deg); }
  78%  { opacity: 1; transform: perspective(700px) rotateY(0deg); }
  86%  { opacity: 0; transform: perspective(700px) rotateY(92deg); }
  100% { opacity: 0; transform: perspective(700px) rotateY(-92deg); }
}
@keyframes drop {
  0%   { opacity: 0; transform: translateY(-14px) scale(.9); }
  3%   { opacity: 1; transform: translateY(2px) scale(1.02); }
  6%   { opacity: 1; transform: translateY(0) scale(1); }
  78%  { opacity: 1; transform: translateY(0) scale(1); }
  86%  { opacity: 0; transform: translateY(-10px) scale(.9); }
  100% { opacity: 0; transform: translateY(-14px) scale(.9); }
}
@keyframes fade {
  0%   { opacity: 0; }
  3%   { opacity: 1; }
  78%  { opacity: 1; }
  86%  { opacity: 0; }
  100% { opacity: 0; }
}
@keyframes sweep {
  0%   { opacity: 0; transform: translateX(-30%); }
  22%  { opacity: .85; }
  52%  { opacity: .85; transform: translateX(130%); }
  60%  { opacity: 0; transform: translateX(130%); }
  100% { opacity: 0; transform: translateX(-30%); }
}
.anim, .flip, .drop, .fade, .sweep {
  transform-box: fill-box;
  transform-origin: center;
  animation-delay: calc(var(--d, 0) * 1ms);
}
.anim  { animation: pop ${duration}s ease-out 0s infinite both; }
.flip  { animation: flip ${duration}s ease-out 0s infinite both; }
.drop  { animation: drop ${duration}s cubic-bezier(.22,.9,.3,1) 0s infinite both; }
.fade  { animation: fade ${duration}s linear 0s infinite both; }
.sweep { animation: sweep ${duration}s ease-in-out 0s infinite both; }
${extra}
@media (prefers-reduced-motion: reduce) {
  .anim, .flip, .drop, .fade, .sweep { animation: none !important; }
}`;
}

/** Wrap an SVG card in its shell. */
export async function cardSvg({ width, height, theme, title, duration = 12, body, extraCss = '', extra = '' }) {
  const chars = extractText(body);
  const font = await fontFace(chars);
  const css = baseCss({ font, duration, extra: extraCss });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>${css}</style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${theme.card}" stroke="${theme.border}"/>
  ${extra}
  ${body}
</svg>
`;
}

/** A small pill that marks a card as showing sample numbers. */
export function sampleBadge(theme, sample, rightX, y = 12) {
  if (!sample) return '';
  const label = 'Sample data';
  const w = label.length * 7.2 + 22;
  const x = rightX - w;
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="22" rx="11" fill="${theme.shades[1]}" opacity="0.6"/>
    <text x="${x + 11}" y="${y + 15}" font-size="11" fill="${theme.text}" opacity="0.9">${label}</text>
  </g>`;
}

/** Greedy wrap for monospace text. */
export function wrap(value, maxChars) {
  const words = String(value).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (line.length + 1 + word.length <= maxChars) {
      line += ' ' + word;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** A row of small squares used as decoration. */
export function squareRow({ x, y, size, gap, count, fill, delay = 0, step = 90, className = 'anim', opacity = 1 }) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    out += `<rect class="${className}" style="--d:${delay + i * step}" x="${x + i * (size + gap)}" y="${y}" width="${size}" height="${size}" rx="${Math.max(1, size * 0.25)}" fill="${fill}" opacity="${opacity}"/>`;
  }
  return out;
}

export { THEME };
