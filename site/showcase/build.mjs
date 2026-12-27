// Builds the showcase: one page with every clip and the sentence behind it, and one page per scene that can be
// shared on its own (with its poster as the link preview). The pages are written next to this file and committed,
// so a branch can be looked at before it is merged; tests/showcase.test.mjs fails when they are out of date.
// After changing scenes.mjs or this file:  npm run showcase
import fs from 'node:fs';
import path from 'node:path';
import { SCENES, INSTALL } from './scenes.mjs';

const here = import.meta.dirname;
const out = path.resolve(process.argv[2] || here);
const [owner, name] = (process.env.GITHUB_REPOSITORY || 'fournarin/claymation').split('/');
const site = `https://${owner.toLowerCase()}.github.io/${name}/`;
const repo = `https://github.com/${owner}/${name}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function card(s, up) {
  const m = `${up}media/${s.media}`;
  const media = s.still
    ? `<img src="${m}.jpg" alt="${esc(s.title)}: a still made from the sentence below" loading="lazy">`
    : `<video muted loop playsinline preload="none" poster="${m}.jpg" data-src="${m}.mp4" aria-label="${esc(s.title)}, a looping clip"></video>`;
  const how = s.from === 'example'
    ? esc(s.note || 'Polished by hand over many rounds. It comes with the skill.')
    : esc(s.how);
  // The still stands in while the browser sculpts the scene, and the playground opens the same file to change.
  const stage = s.live?.startsWith('stage/'), scene = stage && path.basename(s.live, '.js');
  const live = s.live ? `<a href="${up}../${s.live}${stage ? `&amp;poster=../showcase/media/${s.media}.jpg` : ''}">${esc(s.liveLabel || 'Open it live')}</a>${stage ? `<a href="${up}../playground/#example=${scene}">Change it</a>` : ''}` : '';
  return `
  <article class="card" id="${s.id}" data-from="${s.from}">
    <a class="media${s.still ? ' still' : ''}" href="${up}${s.id}/" style="aspect-ratio: ${s.aspect}" aria-label="${esc(s.title)}, its own page">${media}</a>
    <div class="body">
      <h2><a href="${up}${s.id}/">“${esc(s.prompt)}”</a></h2>
      <p class="how">${how}</p>
      ${s.off ? `<p class="off">Not there yet: ${esc(s.off[0].toLowerCase() + s.off.slice(1))}</p>` : ''}
      <div class="actions">
        <button type="button" data-copy="${esc(s.prompt)}">Copy the sentence</button>
        <a href="${m}.${s.still ? 'jpg' : 'mp4'}" download="claymation-${s.id}.${s.still ? 'jpg' : 'mp4'}">Download ${s.still ? 'JPG' : 'MP4'}${s.small ? ' (640 px)' : ''}</a>
        ${live}<a href="${repo}/blob/main/${s.file}">The code</a>${s.eval ? `<a href="${repo}/blob/main/${s.eval}">How it was tested</a>` : ''}
      </div>
    </div>
  </article>`;
}

const CSS = `
@font-face { font-family: Archivo; src: url(FONT) format('woff2'); font-weight: 100 900; font-stretch: 62% 125%; font-display: swap; }
:root { --paper: #f3e7d3; --edge: #e6d7be; --ink: #2b2422; --soft: #6d5f57; --side: 24px; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 500 17px/1.5 Archivo, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
a, button { color: inherit; font: inherit; } button { background: none; border: 0; padding: 0; cursor: pointer; } a { text-underline-offset: .2em; }
:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; border-radius: 4px; }
.bar { display: flex; align-items: center; gap: 4px 28px; flex-wrap: wrap; padding: 18px var(--side); font-weight: 700; }
.bar a { min-height: 44px; display: inline-flex; align-items: center; text-decoration: none; } .bar a:hover, .bar [aria-current] { text-decoration: underline; text-decoration-thickness: 2px; }
.bar .home { font-weight: 900; font-stretch: 75%; font-size: 25px; margin-right: auto; }
main { max-width: 1360px; margin: 0 auto; padding: 0 var(--side) 64px; }
h1, .part { font-stretch: 62.5%; font-weight: 900; line-height: .92; letter-spacing: -.01em; text-wrap: balance; margin: 0; }
h1 { font-size: clamp(56px, 9vw, 132px); padding: 40px 0 20px; } .part { font-size: clamp(38px, 5vw, 68px); padding-top: 72px; }
.lead, .legend { max-width: 58ch; color: var(--soft); margin: 0 0 24px; } .lead { font-size: 19px; } .legend { margin: 12px 0 32px; }
.install { display: flex; background: #fffaf0; border-radius: 10px; overflow: hidden; max-width: 560px; }
.install code { flex: 1; min-width: 0; padding: 14px 16px; font: 600 15px/1.5 ui-monospace, "SF Mono", Menlo, monospace; overflow-wrap: anywhere; }
.install button { flex: none; min-width: 84px; font-weight: 800; background: var(--ink); color: #fbf5ea; }
.grid { columns: 3 330px; column-gap: 24px; }
.card { break-inside: avoid; margin: 0 0 44px; scroll-margin-top: 20px; }
.media { display: block; background: var(--edge); border-radius: 6px; overflow: hidden; }
.media video, .media img { display: block; width: 100%; height: 100%; object-fit: cover; }
.card h2 { margin: 14px 0 0; font-size: 19px; font-weight: 700; line-height: 1.38; text-wrap: pretty; } .card h2 a { text-decoration: none; } .card h2 a:hover { text-decoration: underline; text-decoration-thickness: 2px; }
.how, .off { margin: 6px 0 0; font-size: 15px; line-height: 1.45; color: var(--soft); }
.actions { display: flex; flex-wrap: wrap; gap: 0 20px; margin: 4px 0 0; font-size: 15px; font-weight: 700; } .actions a, .actions button { min-height: 44px; display: inline-flex; align-items: center; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .25em; text-decoration-color: #2b242244; } .actions :hover { text-decoration-color: currentColor; }
.single { max-width: 860px; } .single .card { margin: 0; } .single .card h2 { font-size: 26px; } .single .media.tall { max-width: 440px; }
footer { margin-top: 64px; padding-top: 24px; border-top: 2px solid var(--edge); color: var(--soft); max-width: none; }
@media (max-width: 520px) { .bar { gap: 0 18px; } .bar .home { font-size: 23px; } }
`;

const JS = `
const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
          const ok = document.execCommand('copy'); t.remove(); return ok; }
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  if (!await copy(b.dataset.copy)) return;
  const was = b.dataset.label || (b.dataset.label = b.textContent);
  b.textContent = b.dataset.done || 'Copied';
  clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = was; }, 1600);
});
// Clips load and play only while on screen, and not at all for people who ask for less motion (they can tap to play).
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver((rows) => rows.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!still) v.play().catch(() => {}); } else v.pause();
}), { rootMargin: '200px' });
document.querySelectorAll('video[data-src]').forEach((v) => {
  if (still) { v.controls = true; v.preload = 'none'; v.src = v.dataset.src; } else seen.observe(v);
});
`;

const page = ({ title, desc, image, video, url, body, up }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${video ? 'video.other' : 'website'}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  ${video ? `<meta property="og:video" content="${video}">\n  <meta property="og:video:type" content="video/mp4">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <style>${CSS.replace('FONT', `${up}../draw/fonts/archivo.woff2`)}</style>
</head>
<body>
<nav class="bar" aria-label="Site"><a class="home" href="${up}../">claymation</a><a href="${up || './'}"${up ? '' : ' aria-current="page"'}>Films</a><a href="${up}../playground/">Playground</a><a href="${repo}">GitHub</a></nav>
<main${up ? ' class="single"' : ''}>
${body}
  <footer>The clips and the code are MIT licensed, so you can post them anywhere. If you do, a link to <a href="${repo}">the repo</a> helps people find it.
    Every shape is made in code, with no downloaded models and no video AI.</footer>
</main>
<script>${JS}</script>
</body>
</html>
`;

const installBox = `<div class="install"><code>${INSTALL}</code><button type="button" data-copy="${INSTALL}">Copy</button></div>`;

fs.mkdirSync(out, { recursive: true });
if (out !== here) fs.cpSync(path.join(here, 'media'), path.join(out, 'media'), { recursive: true });

const made = (from) => SCENES.filter((s) => s.from === from);
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], count = (n) => words[n] ?? n, Count = (n) => String(count(n)).replace(/^./, (c) => c.toUpperCase());
fs.writeFileSync(path.join(out, 'index.html'), page({
  title: 'claymation films: clay clips and the sentence behind each',
  desc: 'Stop-motion clay clips made by coding agents in three.js, each with the exact sentence it came from and an MP4 to download.',
  image: `${site}gallery/social-preview.jpg`, url: `${site}showcase/`, up: '',
  body: `
  <header>
    <h1>Films</h1>
    <p class="lead">${Count(made('eval').length)} made from one sentence, flaws listed. ${Count(made('example').length)} we polished by hand, labelled. Copy a sentence and try it in your own agent.</p>
    ${installBox}
  </header>
  <h2 class="part">From one sentence</h2>
  <p class="legend">A coding agent made each of these from the sentence alone, following the skill. They are kept as they came out.</p>
  <div class="grid">${made('eval').map((s) => card(s, '')).join('')}
  </div>
  <h2 class="part">Polished by hand</h2>
  <p class="legend">These come with the skill and were worked on over many rounds. A fresh run of the same sentence will look different.</p>
  <div class="grid">${made('example').map((s) => card(s, '')).join('')}
  </div>`,
}));

for (const s of SCENES) {
  const dir = path.join(out, s.id);
  fs.mkdirSync(dir, { recursive: true });
  const html = card(s, '../').replace('class="media', `class="media${s.aspect === '9 / 16' ? ' tall' : ''}`);
  fs.writeFileSync(path.join(dir, 'index.html'), page({
    title: `${s.title}, in clay: “${s.prompt}”`,
    desc: s.from === 'eval'
      ? 'Made by a coding agent from this one sentence, using claymation, an open-source skill for stop-motion clay in three.js.'
      : 'A worked example from claymation, an open-source skill for stop-motion clay in three.js.',
    image: `${site}showcase/media/${s.media}.jpg`, video: s.still ? null : `${site}showcase/media/${s.media}.mp4`,
    url: `${site}showcase/${s.id}/`, up: '../',
    body: `
${html}
  <p class="legend">Make your own with your coding agent:</p>
  ${installBox}`,
  }));
}
console.log(`showcase: ${SCENES.length} scenes in ${path.relative(process.cwd(), out) || out}`);
