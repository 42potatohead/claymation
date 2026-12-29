// Writes the repo's star count beside the word GitHub in every page's menu and in the Keep it card. The Pages workflow
// looks the number up when it publishes, so a visitor's browser asks nobody. With no number the link just says GitHub.
//   STARS=1234 node site/build.mjs _site
import fs from 'node:fs';
import path from 'node:path';

const LINK = /(<a href="https:\/\/github\.com\/fournarin\/claymation">(?:Star it on )?GitHub)<\/a>/g;
// The menu of the inner pages has no room for it on a phone.
const STYLE = '<style>.stars { display: inline-block; margin-left: .45em; padding: 0 .55em; border: 2px solid #2b242233; border-radius: 99px; font-size: .86em; line-height: 1.55; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; } .stars i { font-style: normal; color: #b9770a; } @media (max-width: 520px) { .bar .stars { display: none; } } @media (max-width: 350px) { header .stars { margin-left: .2em; padding: 0 .3em; } }</style>';

// Rounded down, the way GitHub shortens it: 987, 1.1k, 12k.
export const short = (n) => (n < 1000 ? `${n}` : n < 10000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace('.0', '')}k` : `${Math.floor(n / 1000)}k`);

export function stars(out, count = process.env.STARS) {
  const n = Number(count); if (!Number.isInteger(n) || n < 1) return 0;
  let pages = 0;
  for (const f of fs.readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    const page = path.join(out, f), html = fs.readFileSync(page, 'utf8'); if (html.search(LINK) < 0) continue;
    const badge = `$1<span class="stars" role="img" aria-label="${short(n)} stars"><i>★</i> ${short(n)}</span></a>`;
    fs.writeFileSync(page, html.replace(LINK, badge).replace('</head>', `${STYLE}\n</head>`)); pages++;
  }
  return pages;
}
