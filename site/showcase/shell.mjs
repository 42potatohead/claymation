import { INSTALL } from './scenes.mjs';

// What the films page and the page of other people's work share: the look, the copy buttons, the clips that play only on
// screen, and the frame round every page. `up` is '../' for a page one folder further down.
const [owner, name] = (process.env.GITHUB_REPOSITORY || 'fournarin/claymation').split('/');
export const site = `https://${owner.toLowerCase()}.github.io/${name}/`;
export const repo = `https://github.com/${owner}/${name}`;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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
@media (max-width: 520px) { .bar { gap: 0 14px; font-size: 16px; } .bar .home { font-size: 23px; } .bar .wide { display: none; } }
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

const FOOTER = `The clips and the code are MIT licensed, so you can post them anywhere. If you do, a link to <a href="${repo}">the repo</a> helps people find it.
    Every shape is made in code, with no downloaded models and no video AI.`;

// A link in the bar, marked when it is the page you are on.
const tab = (id, name, here, up) => `<a href="${id === here ? up || './' : `${up}../${id}/`}"${id === here && !up ? ' aria-current="page"' : ''}>${name}</a>`;

export const page = ({ title, desc, image, video, url, body, up = '', here = 'showcase', css = '', footer = FOOTER }) => `<!doctype html>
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
  <style>${CSS.replace('FONT', `${up}../draw/fonts/archivo.woff2`)}${css}</style>
</head>
<body>
<nav class="bar" aria-label="Site"><a class="home" href="${up}../">claymation</a>${tab('showcase', 'Films', here, up)}${tab('made', 'Made by you', here, up)}<a class="wide" href="${up}../playground/">Playground</a><a href="${repo}">GitHub</a></nav>
<main${up ? ' class="single"' : ''}>
${body}
  <footer>${footer}</footer>
</main>
<script>${JS}</script>
</body>
</html>
`;

export const installBox = `<div class="install"><code>${INSTALL}</code><button type="button" data-copy="${INSTALL}">Copy</button></div>`;
