#!/usr/bin/env node
// Re-render the README gallery into gallery/: an animated WebP for every example. The showreel is
// scripts/reel.mjs, and the explainer pictures and the social preview are scripts/figures.mjs.
//   npm run gallery
//   npm run gallery -- lily-pond pad-hop   (only these)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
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
try {
  for (const s of SHOTS.filter((s) => !only.length || only.includes(s.name))) {
    const run = (...a) => execFileSync(process.execPath, [path.join(skill, 'scripts/render.mjs'), path.join(skill, s.scene), ...(s.args || []), ...a], { stdio: 'inherit', env: { ...process.env, ...s.env } });
    console.log(`\n${s.name}`);
    run('--webp', '--width', String(s.width || 640), '--out', path.join(tmp, s.name));
    fs.copyFileSync(path.join(tmp, `${s.name}.webp`), path.join(out, s.folder || '', `${s.name}.webp`));
    if (s.folder === 'people' && s.name !== 'you') await face(s.name);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\ngallery written to ${out}`);
