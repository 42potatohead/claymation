#!/usr/bin/env node
// Re-render the README gallery into gallery/: an animated WebP for every example. The showreel is
// scripts/reel.mjs, and the explainer pictures and the social preview are scripts/figures.mjs.
//   npm run gallery
//   npm run gallery -- lily-pond pad-hop   (only these)
//   npm run gallery -- <login>             (somebody new in the group photo, see people.js)
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PEOPLE, SHY } from './people.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = path.join(root, 'skills/claymation');
const out = path.join(root, 'gallery');

const SHOTS = [
  { name: 'lily-pond', scene: 'assets/scenes/lily-pond.js' },
  { name: 'breakfast', scene: 'assets/scenes/breakfast.js' },
  { name: 'balloon-hill', scene: 'assets/scenes/balloon-hill.js' },
  { name: 'pad-hop', scene: 'assets/games/pad-hop/scene.js', args: ['--seconds', '8'] },
  { name: 'snail-log', scene: 'assets/scenes/snail-log.js', width: 360 },
  { name: 'clay-letters', scene: 'assets/scenes/clay-letters.js' },
  { name: 'title', scene: '../../scripts/title.js', width: 1280, args: ['--clear', '--ss', '3'] },
  { name: 'everyone', folder: 'people', scene: '../../scripts/people.js', width: 1600, args: ['--clear'] },
];

// GitHub takes the CSS out of a README, so a round picture has to be round in the file. The ring has the colour of
// their clay creature, which is how you find each other's picture and creature.
async function face(login) {
  const got = await fetch(`https://avatars.githubusercontent.com/${login}?s=144`); if (!got.ok) throw new Error(`no picture of ${login}: ${got.status}`);
  const ring = PEOPLE[login]?.color ?? 0xb9b2a8, part = { r: ring >> 16, g: (ring >> 8) & 255, b: ring & 255 }, far = 'hypot(X-71.5,Y-71.5)';
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', '-', '-vf', `scale=124:124:flags=lanczos,format=rgba,pad=144:144:10:10,geq=${[...'rgb'].map((c) => `${c}='if(gt(${far},63),${part[c]},${c}(X,Y))'`).join(':')}:a='255*max(clip(61.5-${far},0,1),min(clip(${far}-64.5,0,1),clip(72-${far},0,1)))'`, '-frames:v', '1', path.join(out, 'people', `${login}.png`)], { input: Buffer.from(await got.arrayBuffer()) });
}

// The part of the README between the two "people" marks: everybody's picture, in the order they stand in the photo.
function credits() {
  const file = path.join(root, 'README.md'), md = fs.readFileSync(file, 'utf8'), all = Object.entries(PEOPLE).filter(([login]) => login !== 'you');
  const link = (href, name, says) => `<a href="${href}" title="${says}"><img src="gallery/people/${name}" width="56" alt="${says}"></a>`;
  const faces = [...all.map(([login, { did }]) => [login, did]), ...Object.entries(SHY)].map(([login, did]) => link(`https://github.com/${login}`, `${login}.png`, `${login}: ${did}`));
  const easy = 'https://github.com/fournarin/claymation/labels/good%20first%20issue';
  const block = `<p align="center">\n${[...faces, link(easy, 'you.svg', 'You? Pick something small')].join('\n')}\n</p>\n\n<p align="center"><img src="gallery/people/everyone.webp" width="830" alt="A group photo in clay: ${all.length} creatures on big steps, each with a name under it and something from what they did, and at the front a plain lump of clay marked you?"></p>`;
  const parts = md.split(/(<!-- \/?people -->)/); if (parts.length !== 5) throw new Error('README.md has lost its people marks');
  parts[2] = `\n${block}\n`; fs.writeFileSync(file, parts.join(''));
}

const asked = process.argv.slice(2), people = asked.filter((a) => a !== 'you' && (a in PEOPLE || a in SHY));
const only = people.length ? [...asked.filter((a) => !people.includes(a)), 'everyone'] : asked;
fs.mkdirSync(path.join(out, 'people'), { recursive: true });
for (const login of asked.length ? people : [...Object.keys(PEOPLE).filter((a) => a !== 'you'), ...Object.keys(SHY)]) await face(login);
const tmp = fs.mkdtempSync(path.join(out, '.frames-'));
const active = new Set();
let aborted = false, signalExit = null, stopPromise = null;
const runChild = (cmd, a, env) => new Promise((resolve, reject) => {
  if (aborted) return reject(new Error('aborted'));
  const p = spawn(cmd, a, { stdio: ['ignore', 'inherit', 'inherit'], env });
  active.add(p);
  p.on('error', (e) => { active.delete(p); reject(e); });
  p.on('close', (code, sig) => { active.delete(p); code === 0 ? resolve() : reject(new Error(`${cmd} ${code != null ? `exited ${code}` : `killed by ${sig}`}`)); });
});
const stopAll = () => {
  if (stopPromise) return stopPromise;
  aborted = true;
  const live = [...active].filter((p) => p.exitCode === null && p.signalCode === null);
  for (const p of live) { try { p.kill('SIGTERM'); } catch {} }
  const timer = setTimeout(() => {
    for (const p of live) if (p.exitCode === null && p.signalCode === null) { try { p.kill('SIGKILL'); } catch {} }
  }, 2000);
  timer.unref();
  stopPromise = Promise.all(live.map((p) => new Promise((r) => {
    if (p.exitCode !== null || p.signalCode !== null) return r();
    const done = () => { p.off('close', done); p.off('error', done); r(); };
    p.once('close', done); p.once('error', done);
  }))).finally(() => clearTimeout(timer));
  return stopPromise;
};
const onSig = (sig) => { signalExit = sig === 'SIGINT' ? 130 : 143; stopAll(); };
process.once('SIGINT', onSig);
process.once('SIGTERM', onSig);
let runners = [];
try {
  const queue = SHOTS.filter((s) => !only.length || only.includes(s.name));
  const concurrency = Math.min(queue.length, Math.max(1, Math.min(3, os.availableParallelism?.() ?? 3)));
  const childEnv = concurrency > 1 ? { ...process.env, CLAY_SCULPT_THREADS: process.env.CLAY_SCULPT_THREADS || '2' } : process.env;
  let next = 0;
  runners = Array.from({ length: concurrency }, async () => {
    while (!aborted && next < queue.length) {
      const s = queue[next++];
      const tmpBase = path.join(tmp, `${s.folder ? `${s.folder}-` : ''}${s.name}`);
      console.log(`\n${s.name}`);
      await runChild(process.execPath, [
        path.join(skill, 'scripts/render.mjs'), path.join(skill, s.scene),
        ...(s.args || []), ...(concurrency > 1 ? ['--workers', '1'] : []), '--webp', '--width', String(s.width || 640), '--out', tmpBase,
      ], s.env ? { ...childEnv, ...s.env } : childEnv);
      if (!aborted) {
        fs.renameSync(`${tmpBase}.webp`, path.join(out, s.folder || '', `${s.name}.webp`));
        if (s.name === 'everyone') credits();
      }
    }
  });
  await Promise.all(runners);
  if (aborted) await stopAll();
} catch (err) {
  await stopAll();
  await Promise.allSettled(runners);
  if (signalExit == null) throw err;
} finally {
  process.off('SIGINT', onSig);
  process.off('SIGTERM', onSig);
  fs.rmSync(tmp, { recursive: true, force: true });
}
if (signalExit != null) process.exit(signalExit);
console.log(`\ngallery written to ${out}`);
