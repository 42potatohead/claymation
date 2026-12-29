// The gold pictures in the README that keep themselves up to date: npm and the tests under the laurel, and the climb
// of the stars further down. Each comes for light and for dark pages, and the lettering is the laurel's own.
//   node site/proof/draw.mjs out [facts.json]     without facts it draws the ones kept in kept.json, which carry their date
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), here = import.meta.dirname, LETTERS = read(path.join(here, 'letters.json'));
const LOOK = {
  light: { ink: '#2a2013', gold: ['#8a5a10', '#c98f2b', '#9a6714'], soft: '#8a6118', line: '#8a6118' },
  dark: { ink: '#f8ecd0', gold: ['#c58a2c', '#f7dc93', '#d9a03a'], soft: '#d9b465', line: '#d9b465' },
};
const n1 = (v) => +v.toFixed(1), comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const DAY = (d) => { const [, day, month, year] = new Date(d).toUTCString().match(/(\d+) (\w+) (\d+)/); return `${+day} ${month} ${year}`.toUpperCase(); };

// A line of capitals: its outline as one path, and how wide it is. `size` is the size of the type, capitals are 0.7 of it.
function words(say, size, track = 0.12) {
  let x = 0, d = ''; const k = size / 1000;
  for (const ch of say) { const [w, p] = LETTERS[ch] ?? LETTERS[' ']; if (p) d += `<path transform="translate(${n1(x)})" d="${p}"/>`; x += w + track * 1000; }
  const wide = (x - track * 1000) * k;
  return { wide, at: (px, py, fill, anchor = 0) => `<g fill="${fill}" transform="translate(${n1(px - wide * anchor)} ${n1(py)}) scale(${+k.toFixed(4)} ${-+k.toFixed(4)})">${d}</g>` };
}
const gold = (c, id = 'g') => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c.gold[0]}"/><stop offset=".5" stop-color="${c.gold[1]}"/><stop offset="1" stop-color="${c.gold[2]}"/></linearGradient>`;
const svg = (w, h, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n1(w)} ${n1(h)}" width="${n1(w)}" height="${n1(h)}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

// One small fact: a gold mark and a few letters.
const MARKS = {
  yes: '<path d="M1 7.5 5.5 12 14 2.5" fill="none" stroke="url(#g)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  no: '<path d="M2 2 13 13M13 2 2 13" fill="none" stroke="#d1442f" stroke-width="2.2" stroke-linecap="round"/>',
  gem: '<path d="M7.5 .5 14 7.5 7.5 14.5 1 7.5Z" fill="url(#g)"/>',
};
function fact(c, say, mark, title) {
  const w = words(say, 15, 0.11);
  return svg(w.wide + 24, 24, title, `<defs>${gold(c)}</defs><g transform="translate(1 4.5)">${MARKS[mark]}</g>${w.at(23, 17.3, c.ink)}`);
}

// The climb. The big number stands in the corner at the top left for as long as the line leaves it empty, and above the
// line after that.
const HN = Date.parse('2026-12-28T17:29:00Z');
function climb(c, f) {
  const W = 960, L = 24, R = 872, end = Date.parse(f.at);
  const pts = [...f.climb.map(([t, n]) => [Date.parse(t), n]).filter(([t]) => t <= end), [end, f.stars]], from = pts[0][0];
  const step = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000].find((s) => f.stars / s < 4) ?? 250000, top = f.stars * 1.04;
  const big = words(comma(f.stars), 112, 0.01), label = words('STARS ON GITHUB', 27, 0.16), corner = L + Math.max(big.wide, label.wide) + 30;
  const X = (t) => L + (R - L) * (t - from) / (end - from || 1), taken = X(HN) < corner + 10 || pts.some(([t, n]) => X(t) < corner && n > top * 0.4), T = taken ? 206 : 40, B = T + 316, H = B + 74;
  const Y = (n) => B - (B - T) * n / top;
  const line = pts.map(([t, n], i) => `${i ? 'L' : 'M'}${n1(X(t))} ${n1(Y(n))}`).join('');
  // A rule that would run through the big number starts after it.
  const rules = []; for (let n = step; n < top; n += step) rules.push(`<path d="M${n1(!taken && Y(n) < 180 ? corner : L)} ${n1(Y(n))}H${R}" stroke="${c.line}" stroke-opacity=".16"/>${words(comma(n), 19, 0.04).at(R + 16, Y(n) + 6.5, c.soft)}`);
  const hx = X(HN), hn = [words('#1 ON', 21), words('HACKER NEWS', 21)], left = hx > W / 2;
  const beside = pts.find(([t]) => X(t) > hx + 170), low = left || !beside || Y(beside[1]) < (T + B) / 2;     // the words keep clear of the line
  const mark = hx < L ? '' : `<path d="M${n1(hx)} ${T}V${B}" stroke="url(#v)" stroke-width="1.5" stroke-dasharray="2 6" stroke-linecap="round"/>${hn.map((w, i) => w.at(hx + (left ? -16 : 16), (low ? B - 74 : T + 30) + i * 27, c.ink, left ? 1 : 0)).join('')}`;
  const ex = X(end), ey = Y(f.stars);
  return svg(W, H, `${comma(f.stars)} stars on GitHub by ${DAY(f.at)}, and the line of how they came`, `<defs>${gold(c)}<linearGradient id="v" gradientUnits="userSpaceOnUse" x1="0" y1="${T}" x2="0" y2="${B}"><stop stop-color="${c.gold[1]}"/><stop offset="1" stop-color="${c.gold[0]}"/></linearGradient><linearGradient id="a" gradientUnits="userSpaceOnUse" x1="0" y1="${T}" x2="0" y2="${B}"><stop stop-color="${c.gold[1]}" stop-opacity=".38"/><stop offset="1" stop-color="${c.gold[1]}" stop-opacity="0"/></linearGradient></defs>
${rules.join('')}<path d="M${L} ${B}H${R}" stroke="${c.line}" stroke-opacity=".5"/>
${big.at(L, 122, 'url(#g)')}${label.at(L + 4, 164, c.ink)}
<path d="${line}L${n1(ex)} ${B}L${L} ${B}Z" fill="url(#a)"/>${mark}<path d="${line}" fill="none" stroke="url(#v)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="${n1(ex)}" cy="${n1(ey)}" r="8" fill="${c.gold[1]}" opacity=".35"><animate attributeName="r" values="8;22;8" dur="4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".4;0;.4" dur="4s" repeatCount="indefinite"/></circle><circle cx="${n1(ex)}" cy="${n1(ey)}" r="7" fill="${c.gold[1]}"/>
${words(DAY(from), 19, 0.08).at(L, B + 38, c.soft)}${words(DAY(end), 19, 0.08).at(R, B + 38, c.soft, 1)}`);
}

export function proof(out, facts) {
  const f = facts && fs.existsSync(facts) ? read(facts) : { ...read(path.join(here, 'kept.json')), npm: null, tests: null };
  fs.mkdirSync(out, { recursive: true });
  for (const [mode, c] of Object.entries(LOOK)) {
    const pictures = {
      npm: fact(c, f.npm ? `NPM ${f.npm}` : 'ON NPM', 'gem', f.npm ? `Version ${f.npm} on npm` : 'On npm'),
      tests: f.tests === null ? fact(c, 'TESTS', 'gem', 'Tests') : fact(c, f.tests ? 'TESTS PASSING' : 'TESTS FAILING', f.tests ? 'yes' : 'no', f.tests ? 'Tests are passing' : 'Tests are failing'),
      stars: climb(c, f),
    };
    for (const [name, text] of Object.entries(pictures)) fs.writeFileSync(path.join(out, `${name}-${mode}.svg`), text);
  }
  return f;
}
if (import.meta.main ?? process.argv[1]?.endsWith('draw.mjs')) proof(path.resolve(process.argv[2] || 'out/proof'), process.argv[3]);
