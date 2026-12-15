/**
 * about.mjs - a git log --graph panel where every commit is an "about" line.
 */
import { createHash } from 'node:crypto';
import { THEME, esc, text, rect, roundRect, fmtDate } from '../core.mjs';
import { cardSvg, wrap } from '../svg.mjs';

function shortHash(message) {
  return createHash('sha1').update(String(message)).digest('hex').slice(0, 7);
}

export async function aboutCard({ config, theme }) {
  const W = 1280;
  const rows = config.about || [];
  const rowH = 44;
  const panelTop = 74;
  const H = panelTop + rows.length * rowH + 74;
  const gutterX = 66;

  const body = [];
  body.push(
    `<rect x="36" y="52" width="${W - 72}" height="${H - 88}" rx="12" fill="${theme.mode === 'light' ? '#FFFFFF' : '#1A1430'}" opacity="${theme.mode === 'light' ? 0.55 : 0.5}" stroke="${theme.border}"/>`,
  );
  body.push(
    `<circle cx="58" cy="36" r="5" fill="${theme.shades[2]}"/><circle cx="76" cy="36" r="5" fill="${theme.shades[1]}"/><circle cx="94" cy="36" r="5" fill="${theme.shades[0]}"/>`,
  );
  body.push(
    `<text x="118" y="41" font-size="14" fill="${theme.sub}" class="fade" style="--d:100">git log --graph --date=short</text>`,
  );

  rows.forEach((entry, index) => {
    const y = panelTop + 26 + index * rowH;
    const delay = 500 + index * 420;
    const message = String(entry.message || '');
    const hash = shortHash(message);
    const date = entry.date || '';
    const maxChars = Math.floor((W - 72 - 360) / 8.4);
    const lines = wrap(message, maxChars);
    const textX = index === 0 ? gutterX + 238 : gutterX + 106;

    body.push(
      `<text x="${gutterX}" y="${y}" font-size="15" fill="${theme.accent}" font-weight="700" class="anim" style="--d:${delay}">*</text>`,
    );
    body.push(
      `<text x="${gutterX + 24}" y="${y}" font-size="15" fill="${theme.signal}" class="anim" style="--d:${delay + 90}">${hash}</text>`,
    );
    if (index === 0) {
      body.push(
        `<text x="${gutterX + 94}" y="${y}" font-size="13" fill="${theme.sub}" class="anim" style="--d:${delay + 140}">(HEAD -&gt; main)</text>`,
      );
    }
    lines.forEach((line, lineIndex) => {
      body.push(
        `<text x="${textX}" y="${y + lineIndex * 18}" font-size="15" fill="${theme.text}" class="anim" style="--d:${delay + 140 + lineIndex * 60}">${esc(line)}</text>`,
      );
    });
    body.push(
      `<text x="${W - 72}" y="${y}" font-size="14" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:${delay + 180}">${esc(fmtDate(date))}</text>`,
    );
    body.push(
      `<circle cx="${gutterX - 18}" cy="${y - 5}" r="5" fill="${theme.signal}" class="anim" style="--d:${delay}"/>`,
    );
    if (index < rows.length - 1) {
      body.push(
        `<rect x="${gutterX - 20.5}" y="${y - 1}" width="5" height="${rowH - 4}" fill="${theme.signal}" class="anim" style="--d:${delay + 260}"/>`,
      );
    }
  });

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'About me as a git log',
    duration: 12,
    body: body.join('\n  '),
  });
}
