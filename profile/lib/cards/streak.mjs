/**
 * streak.mjs - the whole year as a contribution grid, with the longest
 * streak lighting up one day at a time.
 */
import { THEME, esc, text, fmt, fmtDate, level } from '../core.mjs';
import { cardSvg, sampleBadge } from '../svg.mjs';

export async function streakCard({ config, theme, data }) {
  const W = 1280;
  const H = 320;
  const sample = !!data?.sample;
  const days = data?.contributions?.days || [];
  const streak = data?.streak || {};

  const cell = 12;
  const gap = 3;
  const step = cell + gap;
  const cols = 53;
  const rows = 7;
  const graphX = 44;
  const graphY = 122;

  const streakDays = new Set(streak.longestDays || []);

  const body = [];
  body.push(`<text x="44" y="46" font-size="22" font-weight="700" fill="${theme.text}" class="anim" style="--d:100">Contribution streak</text>`);
  body.push(`<text x="330" y="46" font-size="13" fill="${theme.sub}" class="anim" style="--d:180">the last 52 weeks</text>`);
  if (sample) body.push(sampleBadge(theme, sample, W - 40, 12));

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;
  for (let col = 0; col < cols; col += 1) {
    const day = days[col * rows];
    if (!day) break;
    const month = new Date(day.date + 'T00:00:00Z').getUTCMonth();
    if (month !== lastMonth) {
      lastMonth = month;
      body.push(
        `<text x="${graphX + col * step}" y="${graphY - 10}" font-size="11" fill="${theme.sub}" class="fade" style="--d:150">${monthNames[month]}</text>`,
      );
    }
  }

  let streakIndex = 0;
  for (let col = 0; col < cols; col += 1) {
    for (let row = 0; row < rows; row += 1) {
      const day = days[col * rows + row];
      if (!day) continue;
      const lvl = level(day.contributionCount);
      const x = graphX + col * step;
      const y = graphY + row * step;
      body.push(
        `<rect class="anim" style="--d:${250 + ((col * 7 + row) % 1200)}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${theme.shades[lvl]}"/>`,
      );
      if (streakDays.has(day.date)) {
        body.push(
          `<rect class="anim" style="--d:${1800 + streakIndex * 55}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${theme.signal}" stroke="${theme.glow}" stroke-width="0.6"/>`,
        );
        streakIndex += 1;
      }
    }
  }

  const legendY = graphY + rows * step + 18;
  body.push(`<text x="${graphX}" y="${legendY + 9}" font-size="11" fill="${theme.sub}" class="fade" style="--d:200">less</text>`);
  theme.shades.forEach((shade, i) => {
    body.push(
      `<rect class="anim" style="--d:${300 + i * 60}" x="${graphX + 34 + i * 16}" y="${legendY}" width="12" height="12" rx="3" fill="${shade}"/>`,
    );
  });
  body.push(`<text x="${graphX + 34 + theme.shades.length * 16 + 6}" y="${legendY + 9}" font-size="11" fill="${theme.sub}" class="fade" style="--d:200">more</text>`);

  const panelX = 920;
  const panelW = W - panelX - 40;
  body.push(
    `<rect x="${panelX}" y="80" width="${panelW}" height="200" rx="14" fill="${theme.shades[0]}" opacity="0.55" stroke="${theme.border}" class="fade" style="--d:200"/>`,
  );

  const rowsInfo = [
    { label: 'Total contributions', value: fmt(data?.totals?.contributions || 0), note: 'last 12 months' },
    {
      label: 'Current streak',
      value: (streak.current || 0) + ' days',
      note: streak.currentStart ? fmtDate(streak.currentStart) + ' - ' + fmtDate(streak.currentEnd) : 'no active streak',
    },
    {
      label: 'Longest streak',
      value: (streak.longest || 0) + ' days',
      note: streak.longestStart ? fmtDate(streak.longestStart) + ' - ' + fmtDate(streak.longestEnd) : 'no streak yet',
    },
  ];

  rowsInfo.forEach((row, i) => {
    const y = 116 + i * 56;
    body.push(
      `<text x="${panelX + 26}" y="${y}" font-size="13" fill="${theme.sub}" class="anim" style="--d:${400 + i * 200}">${esc(row.label)}</text>`,
    );
    body.push(
      `<text x="${panelX + 26}" y="${y + 26}" font-size="24" font-weight="700" fill="${theme.text}" class="anim" style="--d:${480 + i * 200}">${esc(row.value)}</text>`,
    );
    body.push(
      `<text x="${panelX + panelW - 26}" y="${y + 26}" font-size="12" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:${540 + i * 200}">${esc(row.note)}</text>`,
    );
  });

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'My contribution streak',
    duration: 14,
    body: body.join('\n  '),
  });
}
