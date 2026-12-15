#!/usr/bin/env node
/**
 * render.mjs - draw every card in light and dark, then write README.md.
 *
 * Reads profile/config.json for the details and profile/data/github.json for
 * the real numbers. With no fetched data it renders sample numbers and the
 * cards that use them get a "Sample data" label.
 */
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { THEME, sampleData } from './lib/core.mjs';
import { headerCard } from './lib/cards/header.mjs';
import { aboutCard } from './lib/cards/about.mjs';
import { stackCard } from './lib/cards/stack.mjs';
import { statsCard } from './lib/cards/stats.mjs';
import { languagesCard } from './lib/cards/languages.mjs';
import { streakCard } from './lib/cards/streak.mjs';
import { projectsHeadingCard, projectCard } from './lib/cards/projects.mjs';
import { linkCard } from './lib/cards/links.mjs';
import { footerCard } from './lib/cards/footer.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const CARD_DIR = resolve(HERE, 'cards');
const DATA_FILE = resolve(HERE, 'data/github.json');

const config = JSON.parse(await readFile(resolve(HERE, 'config.json'), 'utf8'));

let data = null;
try {
  data = JSON.parse(await readFile(DATA_FILE, 'utf8'));
} catch {
  data = null;
}
if (!data) {
  data = sampleData();
  console.log('No profile/data/github.json found, rendering sample data.');
} else if (data.sample) {
  console.log('The fetched file is marked as sample data.');
}

const photo = resolve(ROOT, config.photo?.file || 'profile/assets/photo.jpg');

await rm(CARD_DIR, { recursive: true, force: true });
await mkdir(CARD_DIR, { recursive: true });

const written = [];

async function emit(name, builder) {
  for (const mode of ['light', 'dark']) {
    const theme = THEME[mode];
    const svg = await builder(theme);
    const file = resolve(CARD_DIR, name + '-' + mode + '.svg');
    await writeFile(file, svg);
    written.push({ name, mode, file, size: svg.length });
  }
}

await emit('header', (theme) => headerCard({ config, theme, photo, data }));
await emit('about', (theme) => aboutCard({ config, theme }));
await emit('stack', (theme) => stackCard({ config, theme }));
await emit('stats', (theme) => statsCard({ config, theme, data }));
await emit('languages', (theme) => languagesCard({ config, theme, data }));
await emit('streak', (theme) => streakCard({ config, theme, data }));
await emit('projects-heading', (theme) => projectsHeadingCard({ config, theme }));

for (let i = 0; i < (config.projects || []).length; i += 1) {
  const project = config.projects[i];
  await emit('project-' + (i + 1), (theme) => projectCard({ config, theme, project, index: i, data }));
}

for (let i = 0; i < (config.links || []).length; i += 1) {
  const link = config.links[i];
  await emit('link-' + (i + 1), (theme) => linkCard({ config, theme, link, index: i }));
}

await emit('footer', (theme) => footerCard({ config, theme }));

/* ------------------------------------------------------------ the README */

function picture(name, alt, { width = '100%' } = {}) {
  return [
    '<picture>',
    '  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/' + name + '-dark.svg">',
    '  <source media="(prefers-color-scheme: light)" srcset="profile/cards/' + name + '-light.svg">',
    '  <img alt="' + alt.replace(/"/g, '&quot;') + '" src="profile/cards/' + name + '-light.svg" width="' + width + '">',
    '</picture>',
  ].join('\n');
}

function linkPicture(name, alt, href) {
  return '<a href="' + href + '" target="_blank" rel="noopener">\n' + picture(name, alt) + '\n</a>';
}

function row(cells) {
  const tds = cells
    .map((cell) => '<td width="' + (cell.width || '49%') + '" valign="top">' + cell.html + '</td>')
    .join('\n');
  return '<table>\n<tr>\n' + tds + '\n</tr>\n</table>';
}

const lines = [];
lines.push(picture('header', config.name + ', ' + config.role + ' from ' + config.location));
lines.push('');
lines.push(picture('about', 'My about me as a git log'));
lines.push('');
lines.push(picture('stack', 'The tools I use'));
lines.push('');
lines.push(
  row([
    { html: picture('stats', 'My GitHub stats: commits, pull requests, issues, stars and repos') },
    { html: picture('languages', 'The languages I write, one square per percent') },
  ]),
);
lines.push('');
lines.push(picture('streak', 'My contribution streak over the last year'));
lines.push('');
lines.push(picture('projects-heading', 'Projects'));
lines.push('');

const projects = config.projects || [];
for (let i = 0; i < projects.length; i += 2) {
  const cells = [];
  for (let j = i; j < Math.min(i + 2, projects.length); j += 1) {
    const project = projects[j];
    cells.push({
      html: linkPicture(
        'project-' + (j + 1),
        project.name + ': ' + project.description,
        project.url,
      ),
    });
  }
  lines.push(row(cells));
  lines.push('');
}

const links = config.links || [];
if (links.length) {
  const cells = links.map((link, i) => ({
    width: '23%',
    html: linkPicture('link-' + (i + 1), link.label + ': ' + (link.handle || link.url), link.url),
  }));
  lines.push(row(cells));
  lines.push('');
}

lines.push(picture('footer', 'git push origin main, everything up-to-date'));
lines.push('');

await writeFile(resolve(ROOT, 'README.md'), lines.join('\n'));

const kb = (bytes) => (bytes / 1024).toFixed(1) + ' KB';
console.log('Rendered ' + written.length + ' SVG files into profile/cards/');
for (const item of written) {
  console.log('  ' + item.name + '-' + item.mode + '.svg  ' + kb(item.size));
}
console.log('Wrote README.md');
