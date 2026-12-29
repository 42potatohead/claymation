#!/usr/bin/env node
// The README's explainer pictures. (The social card is a picture of the front page: scripts/toy-reel.mjs.)
// gallery/breakdown.jpg, "from shapes to clay": the same frame of the lily pond rendered three times,
//   1. plain shapes: no hand-made lumps or dents, no baked shadow, a smooth standard material, no lens
//   2. pressed by hand: lumps, thumb dents and baked contact shadow, still on the smooth material
//   3. the skill's own render: clay material, set light and macro lens
// gallery/relight.jpg: one frame of the balloon island under three of the skill's lights.
//   npm run figures
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = path.join(root, 'skills/claymation');
const tmp = fs.mkdtempSync(path.join(root, 'gallery', '.breakdown-'));
const font = '/usr/share/fonts/opentype/inter/Inter-Medium.otf';
const sh = (cmd, a, env) => execFileSync(cmd, a, { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } });
const active = new Set();
let aborted = false, signalExit = null, stopPromise = null;
const shAsync = (cmd, a, env) => new Promise((resolve, reject) => {
  if (aborted) return reject(new Error('aborted'));
  const p = spawn(cmd, a, { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, CLAY_SCULPT_THREADS: process.env.CLAY_SCULPT_THREADS || '2', ...env } });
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

// A scene that wraps the lily pond and takes the clay away again, step by step.
const wrap = path.join(tmp, 'wrap.mjs');
fs.writeFileSync(wrap, `
import * as orig from ${JSON.stringify(pathToFileURL(path.join(skill, 'assets/scenes/lily-pond.js')).href)};
const STAGE = process.env.STAGE;
export const meta = orig.meta;
export async function build(ctx) {
  const { kit, THREE, scene } = ctx;
  const k = STAGE !== 'shapes' ? kit : { ...kit,
    piece: (f, b, c, o = {}) => kit.piece(f, b, c, { ...o, lumps: 0, dents: 0, ao: 0 }),
    strip: (p, l, o = {}) => kit.strip(p, l, { ...o, lumps: 0, shade: 0 }) };
  const live = await orig.build({ ...ctx, kit: k });
  if (STAGE !== 'clay') scene.traverse((o) => {
    const m = o.material; if (!m || Array.isArray(m) || !m.userData?.clay) return;
    o.material = new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.32, metalness: 0,
      vertexColors: STAGE === 'hand' && m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity });
  });
  return live;
}
`);

// A rounded dark pill with white text, pressed onto the bottom left of a tile.
function pill(text, size, file) {
  const lab = `${file}.lab.png`;
  sh('convert', ['-background', 'none', '-fill', 'white', '-font', font, '-pointsize', String(size), `label:${text}`, lab]);
  const [lw, lh] = execFileSync('identify', ['-format', '%w %h', lab]).toString().split(' ').map(Number);
  const [pw, ph] = [lw + 28, lh + 16];
  sh('convert', ['-size', `${pw}x${ph}`, 'xc:none', '-fill', 'rgba(24,18,14,0.62)',
    '-draw', `roundrectangle 0,0 ${pw - 1},${ph - 1} ${ph / 2},${ph / 2}`, lab, '-gravity', 'center', '-composite', file]);
  return file;
}
const renderAsync = (scene, out, args, env) => shAsync(process.execPath, [path.join(skill, 'scripts/render.mjs'), scene, ...args, '--out', out], env);

const STEPS = [
  { stage: 'shapes', lens: false, say: '1  plain shapes, as a 3D tool makes them' },
  { stage: 'hand', lens: false, say: '2  pressed by hand: lumps, dents, contact shadow' },
  { stage: 'clay', lens: true, say: '3  clay surface, set light and macro lens' },
];
const LIGHTS = [
  { light: null, say: 'studio light' },
  { light: 'golden', say: '?light=golden' },
  { light: 'night', say: '?light=night' },
];
let runners = [];
try {
  const jobs = [
    ...STEPS.map((s) => () => renderAsync(wrap, path.join(tmp, s.stage), ['--still', '0.3', '--size', '2560x1440', ...(s.lens ? [] : ['--nolens'])], { STAGE: s.stage })),
    ...LIGHTS.map((l, i) => () => renderAsync(path.join(skill, 'assets/scenes/balloon-hill.js'), path.join(tmp, `light${i}`), ['--still', '1.2', '--size', '1200x750', ...(l.light ? ['--light', l.light] : [])])),
  ];
  const concurrency = Math.min(jobs.length, Math.max(1, Math.min(3, os.availableParallelism?.() ?? 3)));
  let next = 0;
  runners = Array.from({ length: concurrency }, async () => { while (!aborted && next < jobs.length) await jobs[next++](); });
  await Promise.all(runners);
  if (aborted) {
    await stopAll();
  } else {
    const tiles = STEPS.map((s, i) => {
      const out = path.join(tmp, s.stage), tile = path.join(tmp, `t${i}.png`);
      // The frog and its pad, cropped from the full frame (the lens blurs the edges, the middle stays sharp).
      sh('convert', [`${out}.png`, '-crop', '1120x700+200+440', '+repage', '-resize', '600x375', pill(s.say, 19, path.join(tmp, `cap${i}.png`)),
        '-gravity', 'southwest', '-geometry', '+12+12', '-composite', tile]);
      return tile;
    });
    sh('convert', [...tiles, '+append', '-quality', '88', path.join(root, 'gallery', 'breakdown.jpg')]);

    const lit = LIGHTS.map((l, i) => {
      const out = path.join(tmp, `light${i}`), tile = path.join(tmp, `l${i}.png`);
      sh('convert', [`${out}.png`, '-resize', '600x375', pill(l.say, 19, path.join(tmp, `lc${i}.png`)),
        '-gravity', 'southwest', '-geometry', '+12+12', '-composite', tile]);
      return tile;
    });
    sh('convert', [...lit, '+append', '-quality', '88', path.join(root, 'gallery', 'relight.jpg')]);
    console.log('gallery/breakdown.jpg and gallery/relight.jpg written');
  }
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
