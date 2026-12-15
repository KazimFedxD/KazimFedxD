/**
 * footer.mjs - a git push that finishes with everything up to date.
 */
import { THEME, esc, text } from '../core.mjs';
import { cardSvg } from '../svg.mjs';

export async function footerCard({ config, theme }) {
  const W = 1280;
  const H = 168;
  const count = 34;
  const size = 18;
  const gap = 6;
  const x0 = 48;
  const y = 96;

  const body = [];
  body.push(
    `<text x="48" y="52" font-size="17" fill="${theme.text}" class="anim" style="--d:100">$ git push origin main</text>`,
  );
  body.push(
    `<text x="330" y="52" font-size="17" fill="${theme.signal}" class="anim" style="--d:4200">Everything up-to-date</text>`,
  );

  for (let i = 0; i < count; i += 1) {
    const delay = 500 + i * 105;
    body.push(
      `<rect class="anim" style="--d:${delay}" x="${x0 + i * (size + gap)}" y="${y}" width="${size}" height="${size}" rx="5" fill="${theme.signal}"/>`,
    );
  }

  body.push(
    `<rect x="${x0}" y="${y + 34}" width="${count * (size + gap) - gap}" height="3" rx="1.5" fill="${theme.border}" class="fade" style="--d:200"/>`,
  );
  body.push(
    `<text x="${W - 48}" y="${y + 14}" font-size="13" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:300">fedxd.net - Karachi, Pakistan</text>`,
  );

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'git push origin main',
    duration: 13,
    body: body.join('\n  '),
  });
}
