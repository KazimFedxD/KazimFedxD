/**
 * projects.mjs - the section heading plus one card per repository.
 */
import { THEME, esc, text } from '../core.mjs';
import { cardSvg, wrap } from '../svg.mjs';

const LANG_COLORS = {
  Python: '#3572A5',
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Java: '#b07219',
  'C#': '#178600',
  'C++': '#f34b7d',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Go: '#00ADD8',
  Rust: '#dea584',
  Kotlin: '#A97BFF',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Dart: '#00B4AB',
  Vue: '#41b883',
};

export async function projectsHeadingCard({ config, theme }) {
  const W = 1280;
  const H = 104;
  const body = [];
  body.push(`<text x="48" y="62" font-size="26" font-weight="700" fill="${theme.text}" class="anim" style="--d:100">Projects</text>`);
  body.push(
    `<text x="200" y="62" font-size="14" fill="${theme.sub}" class="anim" style="--d:200">${(config.projects || []).length} things I have been building</text>`,
  );

  let x = W - 48;
  for (let i = 0; i < 16; i += 1) {
    const delay = 250 + i * 70;
    x -= 16;
    body.push(
      `<rect class="anim" style="--d:${delay}" x="${x}" y="44" width="12" height="12" rx="3" fill="${i % 5 === 4 ? theme.signal : theme.shades[1 + (i % 4)]}"/>`,
    );
    x -= 4;
  }

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: 'Projects',
    duration: 12,
    body: body.join('\n  '),
  });
}

export async function projectCard({ config, theme, project, index, data }) {
  const W = 630;
  const H = 212;
  const delay = index * 160;
  const repo = (data?.repos || []).find((r) => r.name === project.name);
  const langColor = (repo && repo.languageColor) || LANG_COLORS[project.language] || '#8B949E';

  const body = [];
  body.push(
    `<rect x="26" y="26" width="30" height="30" rx="8" fill="${theme.shades[0]}" stroke="${theme.border}" class="anim" style="--d:${delay + 100}"/>`,
  );
  body.push(
    `<path d="M35 37 l7 -4 l7 4 l-7 4 z" fill="${theme.shades[3]}" class="anim" style="--d:${delay + 180}"/><path d="M35 37 v9 l7 4 v-9 z" fill="${theme.shades[2]}" class="anim" style="--d:${delay + 220}"/><path d="M49 37 v9 l-7 4 v-9 z" fill="${theme.shades[1]}" class="anim" style="--d:${delay + 260}"/>`,
  );
  body.push(
    `<text x="70" y="50" font-size="19" font-weight="700" fill="${theme.text}" class="anim" style="--d:${delay + 140}">${esc(project.name)}</text>`,
  );
  body.push(
    `<circle cx="58" cy="67" r="4" fill="${langColor}" class="anim" style="--d:${delay + 200}"/>`,
  );
  body.push(
    `<text x="70" y="71" font-size="12" fill="${theme.sub}" class="anim" style="--d:${delay + 180}">${esc(project.language || '')}</text>`,
  );

  const lines = wrap(project.description || '', 62).slice(0, 3);
  lines.forEach((line, i) => {
    body.push(
      `<text x="28" y="${104 + i * 21}" font-size="13" fill="${theme.text}" class="anim" style="--d:${delay + 240 + i * 70}">${esc(line)}</text>`,
    );
  });

  let tagX = 28;
  const tagY = H - 38;
  (project.tags || []).slice(0, 3).forEach((tag, i) => {
    const w = tag.length * 7 + 20;
    body.push(
      `<rect x="${tagX}" y="${tagY - 14}" width="${w}" height="22" rx="11" fill="${theme.shades[0]}" stroke="${theme.border}" class="anim" style="--d:${delay + 420 + i * 90}"/>`,
    );
    body.push(
      `<text x="${tagX + 10}" y="${tagY + 1}" font-size="11" fill="${theme.sub}" class="anim" style="--d:${delay + 460 + i * 90}">${esc(tag)}</text>`,
    );
    tagX += w + 8;
  });

  body.push(
    `<text x="${W - 28}" y="${tagY + 1}" font-size="12" fill="${theme.sub}" text-anchor="end" class="anim" style="--d:${delay + 500}">view repo -&gt;</text>`,
  );

  return cardSvg({
    width: W,
    height: H,
    theme,
    title: project.name + ', ' + (project.description || ''),
    duration: 12,
    body: body.join('\n  '),
  });
}
