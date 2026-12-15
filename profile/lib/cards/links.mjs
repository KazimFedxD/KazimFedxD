/**
 * links.mjs - four small buttons, each one its own card.
 */
import { THEME, esc, text, iconMarkup } from '../core.mjs';
import { cardSvg } from '../svg.mjs';

export async function linkCard({ config, theme, link, index }) {
  const W = 236;
  const H = 96;
  const delay = index * 180;

  const body = [];
  body.push(
    `<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="${theme.shades[0]}" stroke="${theme.border}" class="anim" style="--d:${delay + 100}"/>`,
  );
  body.push(
    `<rect x="14" y="14" width="6" height="${H - 28}" rx="3" fill="${theme.signal}" class="anim" style="--d:${delay + 160}"/>`,
  );
  body.push(`<g class="anim" style="--d:${delay + 220}">${iconMarkup(link.icon, 32, 31, 32, theme.text)}</g>`);
  body.push(
    `<text x="78" y="42" font-size="16" font-weight="700" fill="${theme.text}" class="anim" style="--d:${delay + 280}">${esc(link.label)}</text>`,
  );
  body.push(
    `<text x="78" y="64" font-size="10" fill="${theme.sub}" class="anim" style="--d:${delay + 340}">${esc(link.handle || '')}</text>`,
  );

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: link.label + ' link',
    duration: 12,
    body: body.join('\n  '),
  });
}
