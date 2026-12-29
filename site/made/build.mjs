// Builds the page of things other people made, from pieces.mjs. Written next to this file and committed, like the films
// page; tests/made.test.mjs fails when it is out of date.
// After changing pieces.mjs or this file:  npm run made
import fs from 'node:fs';
import path from 'node:path';
import { PIECES } from './pieces.mjs';
import { site, repo, esc, page } from '../showcase/shell.mjs';

const here = import.meta.dirname;
const out = path.resolve(process.argv[2] || here);
const send = `${repo}/issues/new?template=made.yml`;

// Without a picture the title is the picture.
const tile = (href, colour, text) => `<h2><a class="media tile ${colour}" href="${href}">${esc(text)}</a></h2>`;
const src = (f) => f.startsWith('https://') ? f : `media/${f}`;
const face = ({ picture: p }) => {
  if (!p.clip) return `<img src="${src(p.still)}" alt="${esc(p.alt)}" loading="lazy">`;
  return `<video muted loop playsinline preload="none" poster="${src(p.still)}" data-src="${src(p.clip)}" aria-label="${esc(p.alt)}"></video>`;
};

const card = (s) => `
  <article class="card" id="${s.id}">
    ${s.picture ? `<a class="media" href="${s.see}" style="aspect-ratio: ${s.picture.aspect}" tabindex="-1">${face(s)}</a>
    <h2><a href="${s.see}">${esc(s.title)}</a></h2>` : tile(s.see, s.colour, s.title)}
    <p class="by">by <a href="${s.who}">${esc(s.by)}</a></p>
    <p class="how">${esc(s.what)}</p>${s.ask ? `
    <p class="how">Made from one sentence: “${esc(s.ask)}”</p>` : ''}
    <div class="actions">
      <a href="${s.see}">${s.seeLabel}</a>${s.code ? `<a href="${s.code}">The code</a>` : ''}${s.ask ? `
      <button type="button" data-copy="${esc(s.ask)}">Copy the sentence</button>` : ''}
    </div>
  </article>`;

const css = `
.card h2:has(.tile) { margin: 0 0 14px; }
.card h2 .tile, .card h2 .tile:hover { display: flex; align-items: flex-end; min-height: 250px; padding: 22px 24px; font-stretch: 62.5%; font-weight: 900; font-size: clamp(50px, 5.4vw, 76px); line-height: .88; letter-spacing: -.01em; text-wrap: balance; text-decoration: none; }
.sea { background: #a9d3dc; } .butter { background: #f0c453; } .night { background: #2f3350; color: #ffd48a; } .lilac { background: #c9bce6; } .leaf { background: #9fc37a; } .you { background: #d8452e; color: #fff6ea; }
.media { transition: transform .25s; } a.media:hover { transform: rotate(-.6deg) scale(1.01); }
.card h2 { font-size: 22px; line-height: 1.25; } .by { margin: 2px 0 0; font-weight: 700; } .by a { text-decoration-thickness: 2px; text-decoration-color: #2b242244; } .by a:hover { text-decoration-color: currentColor; }
@media (prefers-reduced-motion: reduce) { .media { transition: none; } a.media:hover { transform: none; } }
`;

fs.mkdirSync(out, { recursive: true });
if (out !== here) fs.cpSync(path.join(here, 'media'), path.join(out, 'media'), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), page({
  title: 'Made by you: things people made with claymation',
  desc: 'Films, games, stickers and web pages that people made in clay with claymation, each with its maker and a link to the original.',
  image: `${site}gallery/social-preview.jpg`, url: `${site}made/`, here: 'made', css,
  footer: `Each piece belongs to the person who made it, and most pictures here come straight from their own pages. Is one of these yours, and you want it changed or gone? <a href="${repo}/issues/new">Say so</a> and we will do it.`,
  body: `
  <header>
    <h1>Made by you</h1>
    <p class="lead">Clay that other people made with claymation. Take an idea, read the code, then make one of your own.</p>
  </header>
  <div class="grid">${PIECES.map(card).join('')}
  <article class="card" id="yours">
    ${tile(send, 'you', 'Yours goes here')}
    <p class="how">A film, a page, a game, a still, half of something. A link is enough, and you say whether we may show a picture.</p>
    <div class="actions"><a href="${send}">Send it</a><a href="${repo}/discussions/32">Only a drawing? Post it here</a></div>
  </article>
  </div>`,
}));
console.log(`made: ${PIECES.length} pieces in ${path.relative(process.cwd(), out) || out}`);
