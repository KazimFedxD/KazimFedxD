/**
 * stats.mjs - five towers of stacked blocks, one per number.
 */
import { THEME, esc, text, fmt } from '../core.mjs';
import { cardSvg, sampleBadge } from '../svg.mjs';

export async function statsCard({ config, theme, data }) {
  const W = 630;
  const H = 300;
  const sample = !!data?.sample;
  const t = data?.totals || {};

  const items = [
    { label: 'Commits', value: t.commits || 0, color: theme.signal },
    { label: 'Pull requests', value: t.pullRequests || 0, color: theme.shades[3] },
    { label: 'Issues', value: t.issues || 0, color: theme.shades[2] },
    { label: 'Stars', value: t.stars || 0, color: theme.shades[2] },
    { label: 'Repos', value: t.repos || 0, color: theme.shades[1] },
  ];

  const max = Math.max(...items.map((i) => i.value), 1);
  const maxBlocks = 8;
  const blockH = 17;
  const blockW = 86;
  const gapX = 18;
  const totalW = items.length * blockW + (items.length - 1) * gapX;
  const startX = Math.round((W - totalW) / 2);
  const baseY = 224;

  const body = [];
  body.push(`<text x="36" y="44" font-size="22" font-weight="700" fill="${theme.text}" class="anim" style="--d:100">Stats</text>`);
  body.push(`<text x="${W - 36}" y="44" font-size="13" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:200">last 12 months</text>`);
  if (sample) body.push(sampleBadge(theme, sample, W - 36, 12));

  items.forEach((item, index) => {
    const x = startX + index * (blockW + gapX);
    const scaled = Math.max(1, Math.min(maxBlocks, Math.round((Math.log(1 + item.value) / Math.log(1 + max)) * maxBlocks)));
    const top = baseY - scaled * blockH;

    body.push(
      `<text x="${x + blockW / 2}" y="${top - 14}" font-size="25" font-weight="700" fill="${theme.text}" text-anchor="middle" class="anim" style="--d:${300 + index * 160}">${esc(fmt(item.value))}</text>`,
    );

    for (let i = 0; i < scaled; i += 1) {
      const y = baseY - (i + 1) * blockH;
      const delay = 420 + index * 160 + i * 70;
      body.push(
        `<rect class="drop" style="--d:${delay}" x="${x}" y="${y + 2}" width="${blockW}" height="${blockH - 4}" rx="4" fill="${item.color}" opacity="${0.45 + 0.55 * ((i + 1) / scaled)}"/>`,
      );
    }

    body.push(
      `<text x="${x + blockW / 2}" y="${baseY + 26}" font-size="12" fill="${theme.sub}" text-anchor="middle" class="anim" style="--d:${500 + index * 160}">${esc(item.label)}</text>`,
    );
  });

  body.push(`<rect x="36" y="${baseY + 1}" width="${W - 72}" height="2" fill="${theme.border}" class="fade" style="--d:200"/>`);

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'My GitHub stats',
    duration: 12,
    body: body.join('\n  '),
  });
}
