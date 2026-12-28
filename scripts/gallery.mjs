#!/usr/bin/env node
// Re-render the README gallery into gallery/: an animated WebP for every example. The showreel is
// scripts/reel.mjs, and the explainer pictures and the social preview are scripts/figures.mjs.
//   npm run gallery
//   npm run gallery -- lily-pond pad-hop   (only these)
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PEOPLE } from './people.js';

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
  ...Object.keys(PEOPLE).map((who) => ({ name: who, folder: 'people', scene: '../../scripts/people.js', width: 480, args: ['--clear'], env: { WHO: who } })),
];

// GitHub takes the CSS out of a README, so a round picture has to be round in the file. The thin rim keeps a
// picture with a white background round on a white page.
async function face(login) {
  const got = await fetch(`https://avatars.githubusercontent.com/${login}?s=144`); if (!got.ok) throw new Error(`no picture of ${login}: ${got.status}`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', '-', '-vf', `scale=144:144:flags=lanczos,format=rgba,geq=${[...'rgb'].map((c) => `${c}='${c}(X,Y)-(${c}(X,Y)-140)*0.4*clip(hypot(X-71.5,Y-71.5)-67,0,1)'`).join(':')}:a='255*clip(72-hypot(X-71.5,Y-71.5),0,1)'`, '-frames:v', '1', path.join(out, 'people', `${login}.png`)], { input: Buffer.from(await got.arrayBuffer()) });
}

const only = process.argv.slice(2);
fs.mkdirSync(path.join(out, 'people'), { recursive: true });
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
        if (s.folder === 'people' && s.name !== 'you') await face(s.name);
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
