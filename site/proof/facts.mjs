// Looks up what the README's gold pictures say: how many stars and when they came, what is on npm, and how the last test
// run on main went. The Pages workflow runs it each time it publishes, and draw.mjs makes the pictures from the file.
//   GH_TOKEN=... GITHUB_REPOSITORY=owner/name node site/proof/facts.mjs facts.json
import fs from 'node:fs';

const PAGE = 100, ASK = 24;      // stars on one page of GitHub's list, and how many pages to read at most

// `github(path)` and `npm(path)` answer with JSON.
export async function facts(github, npm, now = new Date()) {
  const total = (await github('')).stargazers_count, last = Math.min(400, Math.ceil(total / PAGE));   // GitHub's list ends at page 400
  const few = last <= ASK, pages = few ? Array.from({ length: last }, (_, i) => i + 1) : [...new Set(Array.from({ length: ASK }, (_, i) => 1 + Math.round(i * (last - 1) / (ASK - 1))))];
  const climb = [];
  for (const page of pages) {
    const rows = await github(`/stargazers?per_page=${PAGE}&page=${page}`);
    // Every tenth star is enough for the line, and one from each page once there are too many pages.
    rows.forEach((r, i) => { if (few ? i % 10 === 0 : i === 0) climb.push([r.starred_at, (page - 1) * PAGE + i + 1]); });
  }
  const run = (await github('/actions/workflows/test.yml/runs?branch=main&event=push&status=completed&per_page=10')).workflow_runs.find((r) => ['success', 'failure'].includes(r.conclusion));
  return { at: now.toISOString(), stars: total, climb, npm: (await npm('claymation/latest')).version, tests: run ? run.conclusion === 'success' : null };
}

if (import.meta.main ?? process.argv[1]?.endsWith('facts.mjs')) {
  const get = async (url, headers) => { const r = await fetch(url, { headers }); if (!r.ok) throw new Error(`${r.status} from ${url}`); return r.json(); };
  const github = (path) => get(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY || 'fournarin/claymation'}${path}`, { accept: 'application/vnd.github.star+json', ...(process.env.GH_TOKEN && { authorization: `Bearer ${process.env.GH_TOKEN}` }) });
  fs.writeFileSync(process.argv[2], `${JSON.stringify(await facts(github, (path) => get(`https://registry.npmjs.org/${path}`)))}\n`);
}
