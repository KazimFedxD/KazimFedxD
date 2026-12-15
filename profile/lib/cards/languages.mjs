/**
 * languages.mjs - a 10x10 grid where every square is one percent.
 */
import { THEME, esc, text } from '../core.mjs';
import { cardSvg, sampleBadge } from '../svg.mjs';

export async function languagesCard({ config, theme, data }) {
  const W = 630;
  const H = 344;
  const sample = !!data?.sample;
  const all = data?.languages || [];
  const list = all.slice(0, 6);
  const rest = all.slice(6);
  if (rest.length) {
    list.push({
      name: 'Other',
      bytes: rest.reduce((sum, l) => sum + (l.bytes || 0), 0),
      percent: rest.reduce((sum, l) => sum + l.percent, 0),
      color: '#8B949E',
    });
  }

  const cells = 10;
  const size = 21;
  const gap = 2;
  const gridX = 40;
  const gridY = 84;
  const legendX = gridX + cells * (size + gap) + 26;

  const squares = [];
  let index = 0;
  for (const lang of list) {
    const count = Math.min(cells * cells - index, Math.max(lang.percent > 0 ? 1 : 0, Math.round(lang.percent)));
    for (let i = 0; i < count; i += 1) {
      const col = index % cells;
      const row = Math.floor(index / cells);
      squares.push({
        x: gridX + col * (size + gap),
        y: gridY + row * (size + gap),
        color: lang.color,
        delay: 300 + index * 22,
      });
      index += 1;
    }
  }
  const leftover = cells * cells - index;

  const body = [];
  body.push(`<text x="36" y="44" font-size="22" font-weight="700" fill="${theme.text}" class="anim" style="--d:100">Languages</text>`);
  body.push(`<text x="${W - 36}" y="44" font-size="13" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:200">bytes written</text>`);
  if (sample) body.push(sampleBadge(theme, sample, W - 36, 12));

  for (const sq of squares) {
    body.push(
      `<rect class="anim" style="--d:${sq.delay}" x="${sq.x}" y="${sq.y}" width="${size}" height="${size}" rx="4" fill="${sq.color}"/>`,
    );
  }
  for (let i = 0; i < leftover; i += 1) {
    const col = index % cells;
    const row = Math.floor(index / cells);
    body.push(
      `<rect class="anim" style="--d:${300 + index * 22}" x="${gridX + col * (size + gap)}" y="${gridY + row * (size + gap)}" width="${size}" height="${size}" rx="4" fill="${theme.shades[0]}"/>`,
    );
    index += 1;
  }

  list.forEach((lang, i) => {
    const y = gridY + 14 + i * 28;
    body.push(
      `<rect class="anim" style="--d:${600 + i * 120}" x="${legendX}" y="${y - 10}" width="12" height="12" rx="3" fill="${lang.color}"/>`,
    );
    body.push(
      `<text x="${legendX + 22}" y="${y}" font-size="13" fill="${theme.text}" class="anim" style="--d:${640 + i * 120}">${esc(lang.name)}</text>`,
    );
    body.push(
      `<text x="${W - 36}" y="${y}" font-size="13" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:${680 + i * 120}">${lang.percent.toFixed(1)}%</text>`,
    );
  });

  body.push(
    `<text x="${gridX}" y="${gridY + cells * (size + gap) + 18}" font-size="12" fill="${theme.sub}" class="fade" style="--d:200">each square is 1%</text>`,
  );

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'Languages I write',
    duration: 12,
    body: body.join('\n  '),
  });
}
