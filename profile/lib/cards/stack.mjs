/**
 * stack.mjs - the tool belt, eight square tiles per row.
 */
import { THEME, esc, text, roundRect, iconMarkup } from '../core.mjs';
import { cardSvg } from '../svg.mjs';

export async function stackCard({ config, theme }) {
  const W = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const perRow = 8;
  const rows = Math.ceil(tools.length / perRow) || 1;
  const padX = 48;
  const gap = 16;
  const tile = Math.floor((W - padX * 2 - gap * (perRow - 1)) / perRow);
  const labelH = 26;
  const rowH = tile + labelH + 18;
  const top = 78;
  const H = top + rows * rowH + 34;

  const body = [];
  body.push(
    `<text x="${padX}" y="46" font-size="24" font-weight="700" fill="${theme.text}" class="anim" style="--d:100">Stack</text>`,
  );
  body.push(
    `<text x="${padX + 110}" y="46" font-size="15" fill="${theme.sub}" class="anim" style="--d:200">the tools I reach for every day</text>`,
  );

  tools.forEach((tool, index) => {
    const row = Math.floor(index / perRow);
    const col = index % perRow;
    const x = padX + col * (tile + gap);
    const y = top + row * rowH;
    const delay = 300 + index * 130;

    body.push(
      `<g class="flip" style="--d:${delay}">
        <rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="18" fill="${theme.shades[0]}" stroke="${theme.border}"/>
        ${iconMarkup(tool.icon, x + tile / 2 - 24, y + tile / 2 - 30, 48, theme.mode === 'light' ? undefined : undefined)}
      </g>`,
    );
    body.push(
      `<text x="${x + tile / 2}" y="${y + tile + 20}" font-size="14" fill="${theme.text}" text-anchor="middle" class="anim" style="--d:${delay + 160}">${esc(tool.name)}</text>`,
    );
  });

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'My stack',
    duration: 13,
    body: body.join('\n  '),
  });
}
