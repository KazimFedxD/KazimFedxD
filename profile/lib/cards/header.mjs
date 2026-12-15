/**
 * header.mjs - the 1280x420 name card.
 * Photo redrawn as a 40x40 grid of squares on the left, the name in a 5x7
 * pixel font sitting on a contribution graph on the right.
 */
import { THEME, esc, text, rect, roundRect, pixelText, pixelWidth, photoGrid, level } from '../core.mjs';
import { cardSvg, wrap } from '../svg.mjs';

const GRID = 40;

function shadeFor(luminance, mode) {
  // Light mode prints ink where the photo is dark, dark mode where it is
  // bright. The flip keeps the face readable on both backgrounds.
  const v = mode === 'light' ? 1 - luminance : luminance;
  if (v < 0.12) return 0;
  if (v < 0.34) return 1;
  if (v < 0.56) return 2;
  if (v < 0.76) return 3;
  return 4;
}

function randomLevels(cols, rows, seed = 7) {
  let s = seed;
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  const cells = [];
  for (let i = 0; i < cols * rows; i += 1) {
    const r = rand();
    cells.push(r < 0.4 ? 0 : r < 0.72 ? 1 : 2);
  }
  return cells;
}

export async function headerCard({ config, theme, photo, data }) {
  const mode = theme.mode;
  const W = 1280;
  const H = 420;

  const cell = 7;
  const photoX = 56;
  const photoY = 74;
  const gridW = GRID * cell;

  const { pixels } = await photoGrid(photo, config.photo?.focus || {}, GRID);

  // Photo squares, grouped per shade so the markup stays small.
  const photoGroups = theme.photoShades.map(() => []);
  for (let i = 0; i < pixels.length; i += 1) {
    const lum = pixels[i] / 255;
    const shade = shadeFor(lum, mode);
    const x = i % GRID;
    const y = Math.floor(i / GRID);
    photoGroups[shade].push(
      `<rect class="anim" style="--d:${120 + (x * 4 + y * 9) % 900}" x="${photoX + x * cell}" y="${photoY + y * cell}" width="${cell - 1}" height="${cell - 1}" rx="1.4"/>`,
    );
  }
  const photoMarkup = photoGroups
    .map((group, i) => (group.length ? `<g fill="${theme.photoShades[i]}">${group.join('')}</g>` : ''))
    .join('');

  // The name on a contribution graph.
  const name = String(config.headerName || config.name || '').toUpperCase();
  const cols = 56;
  const rows = 14;
  const ncell = 12;
  const gridX = 392;
  const gridY = 100;
  const nameCells = pixelText(name);
  const nameWidth = pixelWidth(name);
  const nameStartCol = Math.max(0, Math.floor((cols - nameWidth) / 2));
  const nameRows = 7;
  const nameTop = Math.floor((rows - nameRows) / 2);

  const onName = new Set();
  for (const cellPos of nameCells) {
    if (!cellPos.on) continue;
    onName.add(`${cellPos.x + nameStartCol}:${cellPos.y + nameTop}`);
  }

  const levels = randomLevels(cols, rows, 991);
  const graphGroups = theme.shades.map(() => []);
  const nameSquares = [];
  const lit = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const key = `${x}:${y}`;
      const isName = onName.has(key);
      const lvl = levels[y * cols + x];
      if (isName) {
        nameSquares.push(
          `<rect class="anim" style="--d:${1400 + (x - nameStartCol) * 55}" x="${gridX + x * ncell}" y="${gridY + y * ncell}" width="${ncell - 2}" height="${ncell - 2}" rx="2" fill="${theme.shades[2]}"/>`,
        );
        lit.push(
          `<rect class="anim" style="--d:${1500 + (x - nameStartCol) * 52}" x="${gridX + x * ncell}" y="${gridY + y * ncell}" width="${ncell - 2}" height="${ncell - 2}" rx="2" fill="${theme.signal}" stroke="${theme.glow}" stroke-width="0.7"/>`,
        );
      } else {
        graphGroups[lvl].push(
          `<rect class="anim" style="--d:${120 + ((x * 13 + y * 29) % 1100)}" x="${gridX + x * ncell}" y="${gridY + y * ncell}" width="${ncell - 2}" height="${ncell - 2}" rx="2"/>`,
        );
      }
    }
  }
  const graphMarkup = graphGroups
    .map((group, i) => (group.length ? `<g fill="${theme.shades[i]}">${group.join('')}</g>` : ''))
    .join('');

  const sweepGradient = `<defs>
    <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.signalBright}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${theme.signalBright}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${theme.signalBright}" stop-opacity="0"/>
    </linearGradient>
  </defs>`;

  const sweepWidth = cols * ncell + 40;
  const sweep =
    `<g class="sweep" style="--d:0" opacity="0"><rect x="${gridX - 20}" y="${gridY - 8}" width="${sweepWidth}" height="${rows * ncell + 16}" fill="url(#sweep)"/></g>`;

  const roleLines = wrap(config.role || '', 52).slice(0, 2);
  const roleY = gridY + rows * ncell + 52;

  const body = `
  ${sweepGradient}
  <g>${photoMarkup}</g>
  <rect x="${photoX - 10}" y="${photoY - 10}" width="${gridW + 20}" height="${gridW + 20}" rx="14" fill="none" stroke="${theme.border}"/>
  ${graphMarkup}
  ${nameSquares.join('')}
  ${lit.join('')}
  ${sweep}
  <text x="${gridX}" y="46" font-size="15" fill="${theme.sub}" class="anim" style="--d:200">${esc(data?.user?.login || config.username)} · ${esc(config.name)}</text>
  ${roleLines
    .map((line, i) => `<text x="${gridX}" y="${roleY + i * 28}" font-size="21" font-weight="700" fill="${theme.text}" class="anim" style="--d:${600 + i * 200}">${esc(line)}</text>`)
    .join('')}
  <text x="${gridX}" y="${roleY + roleLines.length * 28 + 10}" font-size="17" fill="${theme.sub}" class="anim" style="--d:900">${esc(config.location)}</text>
  `;

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: `${config.name}, ${config.role} from ${config.location}`,
    duration: 13,
    body,
  });
}
