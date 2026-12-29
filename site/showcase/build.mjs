// Builds the showcase: one page with every clip and the sentence behind it, and one page per scene that can be
// shared on its own (with its poster as the link preview). The pages are written next to this file and committed,
// so a branch can be looked at before it is merged; tests/showcase.test.mjs fails when they are out of date.
// After changing scenes.mjs or this file:  npm run showcase
import fs from 'node:fs';
import path from 'node:path';
import { SCENES } from './scenes.mjs';
import { site, repo, esc, page, installBox } from './shell.mjs';

const here = import.meta.dirname;
const out = path.resolve(process.argv[2] || here);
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
