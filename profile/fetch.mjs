#!/usr/bin/env node
/**
 * fetch.mjs - pull public GitHub data for the profile cards.
 *
 * Reads the GraphQL API with GITHUB_TOKEN (GITHUB_PAT is accepted as a
 * fallback for local runs), then writes profile/data/github.json.
 * With no token it prints a message and exits cleanly, so the render step
 * falls back to sample data.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_FILE = resolve(HERE, 'data/github.json');
const API = 'https://api.github.com/graphql';

const config = JSON.parse(await readFile(resolve(HERE, 'config.json'), 'utf8'));
const TOKEN = process.env.GITHUB_TOKEN || process.env.GITHUB_PAT || '';

if (!TOKEN) {
  console.log('No GITHUB_TOKEN found, skipping the GitHub fetch.');
  console.log('Cards will be rendered from sample data instead.');
  process.exit(0);
}

const QUERY = `
query Profile($login: String!, $repoLimit: Int!) {
  user(login: $login) {
    login
    name
    bio
    location
    url
    websiteUrl
    email
    createdAt
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalRepositoriesWithContributedCommits
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount contributionLevel }
        }
      }
    }
    repositories(first: $repoLimit, ownerAffiliations: OWNER, orderBy: {field: STARGAZERS, direction: DESC}) {
      totalCount
      nodes {
        name
        nameWithOwner
        url
        description
        isFork
        isPrivate
        stargazerCount
        forkCount
        primaryLanguage { name color }
        languages(first: 12, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
    pullRequests(first: 20, orderBy: {field: CREATED_AT, direction: DESC}) {
      totalCount
      nodes { title number state createdAt mergedAt url repository { name } }
    }
    issues(first: 20, orderBy: {field: CREATED_AT, direction: DESC}, states: [OPEN, CLOSED]) {
      totalCount
      nodes { title number state createdAt closedAt url repository { name } }
    }
  }
}
`;

async function graphql(query, variables) {
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'User-Agent': 'kazimfedxd-profile-cards',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`GitHub API responded ${res.status} ${res.statusText}`);
  }
  const json = await res.json();
  if (json.errors && json.errors.length) {
    throw new Error(`GitHub API error: ${json.errors.map((e) => e.message).join('; ')}`);
  }
  return json.data;
}

/** Longest and current run of days with at least one contribution. */
function buildStreak(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const active = sorted.filter((d) => d.contributionCount > 0);

  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;
  let prev = null;

  for (const day of active) {
    if (prev && daysBetween(prev, day.date) === 1) {
      run += 1;
    } else {
      run = 1;
      runStart = day.date;
    }
    prev = day.date;
    if (run > longest) {
      longest = run;
      longestStart = runStart;
      longestEnd = day.date;
    }
  }

  const last = sorted[sorted.length - 1];
  let current = 0;
  let currentEnd = null;
  let cursor = last ? last.date : null;
  if (cursor) {
    // A streak survives a day that has not been committed to yet, so start
    // from today when today is empty and yesterday still counts.
    if (!dayHas(sorted, cursor)) {
      cursor = shiftDate(cursor, -1);
    }
    while (cursor && dayHas(sorted, cursor)) {
      current += 1;
      currentEnd = cursor;
      cursor = shiftDate(cursor, -1);
    }
  }
  const currentStart = current ? shiftDate(currentEnd, -(current - 1)) : null;

  const longestDays = longest
    ? sorted.filter((d) => d.date >= longestStart && d.date <= longestEnd).map((d) => d.date)
    : [];

  return {
    current,
    currentStart,
    currentEnd,
    longest,
    longestStart,
    longestEnd,
    longestDays,
    activeDays: active.length,
  };
}

const DAY = 86400000;
function shiftDate(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  return new Date(d.getTime() + days * DAY).toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / DAY);
}
function dayHas(days, iso) {
  const d = days.find((x) => x.date === iso);
  return !!d && d.contributionCount > 0;
}

let data;
try {
  data = await graphql(QUERY, { login: config.username, repoLimit: 100 });
} catch (err) {
  console.log(`Could not reach the GitHub API: ${err.message}`);
  console.log('Cards will be rendered from sample data instead.');
  process.exit(0);
}

const user = data.user;
if (!user) {
  console.log(`No GitHub user called "${config.username}". Cards will use sample data.`);
  process.exit(0);
}

const cc = user.contributionsCollection;
const calendarDays = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);

const own = user.repositories.nodes.filter((r) => !r.isFork && !r.isPrivate);
const stars = own.reduce((sum, r) => sum + r.stargazerCount, 0);

const langBytes = new Map();
const langColor = new Map();
for (const repo of own) {
  for (const edge of repo.languages.edges) {
    const name = edge.node.name;
    langBytes.set(name, (langBytes.get(name) || 0) + edge.size);
    if (edge.node.color) langColor.set(name, edge.node.color);
  }
}
const langTotal = [...langBytes.values()].reduce((a, b) => a + b, 0);
const languages = [...langBytes.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([name, bytes]) => ({
    name,
    bytes,
    percent: langTotal ? (bytes / langTotal) * 100 : 0,
    color: langColor.get(name) || '#8B949E',
  }));

const payload = {
  fetchedAt: new Date().toISOString(),
  sample: false,
  user: {
    login: user.login,
    name: user.name,
    bio: user.bio,
    location: user.location,
    url: user.url,
    websiteUrl: user.websiteUrl,
    email: user.email,
    createdAt: user.createdAt,
    followers: user.followers.totalCount,
  },
  totals: {
    commits: cc.totalCommitContributions,
    pullRequests: cc.totalPullRequestContributions,
    issues: cc.totalIssueContributions,
    reviews: cc.totalPullRequestReviewContributions,
    repos: own.length,
    publicRepos: own.length,
    totalRepos: user.repositories.totalCount,
    stars,
    contributions: cc.contributionCalendar.totalContributions,
  },
  contributions: {
    total: cc.contributionCalendar.totalContributions,
    days: calendarDays,
  },
  streak: buildStreak(calendarDays),
  languages,
  repos: own.map((r) => ({
    name: r.name,
    nameWithOwner: r.nameWithOwner,
    url: r.url,
    description: r.description,
    language: r.primaryLanguage ? r.primaryLanguage.name : null,
    languageColor: r.primaryLanguage ? r.primaryLanguage.color : null,
    stars: r.stargazerCount,
    forks: r.forkCount,
  })),
  recent: {
    pullRequests: user.pullRequests.nodes.map((p) => ({
      title: p.title,
      number: p.number,
      state: p.state,
      createdAt: p.createdAt,
      mergedAt: p.mergedAt,
      url: p.url,
      repo: p.repository ? p.repository.name : null,
    })),
    issues: user.issues.nodes.map((i) => ({
      title: i.title,
      number: i.number,
      state: i.state,
      createdAt: i.createdAt,
      closedAt: i.closedAt,
      url: i.url,
      repo: i.repository ? i.repository.name : null,
    })),
  },
};

await mkdir(dirname(OUT_FILE), { recursive: true });
await writeFile(OUT_FILE, JSON.stringify(payload, null, 2) + '\n');

console.log(`Fetched ${payload.totals.commits} commits, ${payload.totals.pullRequests} PRs, ${payload.totals.issues} issues, ${payload.totals.stars} stars for ${payload.user.login}.`);
console.log(`Wrote ${OUT_FILE}`);
