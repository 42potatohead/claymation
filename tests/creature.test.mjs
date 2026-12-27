// The creature on the home page: its link format, that every part it offers can be built, that its loop closes, and
// that the site it lives on goes together with every file its pages ask for.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const repo = path.resolve(import.meta.dirname, '..'), assets = path.join(repo, 'skills/claymation/assets');
globalThis.self = globalThis;
const load = (f) => import(pathToFileURL(path.join(assets, f)).href);
const three = createRequire(path.join(repo, 'skills/claymation/package.json')).resolve('three').replace(/three\.cjs$/, 'three.module.js');
const THREE = await import(pathToFileURL(three).href);
const C = await load('scenes/creature.js'), kit = await load('lib/claykit.js');
const { encode, decode, describe, sceneCode } = await import('../site/toy/recipe.js');

const press = { p: { x: 0.21, y: 0.62, z: 0.55 }, n: { x: 0.3, y: 0.1, z: Math.sqrt(1 - 0.1) }, r: 0.165, d: 0.08 };
const close = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} against ${b}`);

test('a creature survives the trip through a link, finger marks and all', () => {
  for (const [k, list] of [...Object.entries(C.PARTS), ['colors', Object.keys(C.COLORS)]]) for (const v of list) {
    const r = C.settle({ [k]: v, seed: 77, presses: [press] }), back = decode(encode(r, C), C);
    assert.deepEqual({ ...back, presses: 0 }, { ...r, presses: 0 });
    const got = back.presses[0];
    for (const a of 'xyz') { close(got.p[a], press.p[a], 0.006, `p.${a}`); close(got.n[a], press.n[a], 0.02, `n.${a}`); }
    close(got.r, press.r, 0.011, 'radius'); close(got.d, press.d, 0.007, 'depth');
  }
  const full = encode({ ...C.DEFAULT, presses: Array(C.PRESSES).fill(press) }, C);
  assert.match(full, /^[\w.-]+$/, 'only URL-safe characters'); assert.ok(full.length < 110, `short enough to paste: ${full.length}`);
});

test('a mangled link is no creature, not a broken one', () => {
  for (const bad of ['', 'install', 'scenes', '1', '1zzzzzzz.1', '2000000.1', '10000110', '10000110.1.!!', '10000110.1.A', '<script>']) assert.equal(decode(bad, C), null, bad);
});

test('a link cannot carry a press with no size, which the shader would divide by', () => {
  assert.ok(decode('10000010.1.jU_DkoAP', C).presses[0].r > 0.05);
});

test('it says what it is in words, and its code is a scene the package can load', () => {
  for (const v of C.PARTS.legs) assert.match(describe(C.settle({ legs: v, top: 'none', pattern: 'plain' })), /^A pear-shaped tomato clay creature with .+/);
  const code = sceneCode({ ...C.DEFAULT, presses: [press] });
  assert.match(describe(C.settle({ body: 'egg' })), /^An egg/);
  assert.match(code, /from 'claymation\/creature'/); assert.match(code, /r: 0\.165, d: 0\.08/);
});

function build(recipe) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), c = C.creature(recipe);
  const set = kit.claySet(scene, c.meta.set);
  return { scene, live: c.build({ THREE, kit, scene, camera, aspect: 1.5, set, headless: true }) };
}
const poseOf = (root) => { const out = []; root.traverse((o) => { o.updateMatrix(); out.push(...o.matrix.elements); }); return out; };

test('every part builds, and swapping parts on a live creature leaves nothing behind', () => {
  const { live } = build({});
  const count = () => { let n = 0; live.root.traverse((o) => { if (o.isMesh) { n++; assert.ok(o.geometry.attributes.position.count > 0); } }); return n; };
  const before = count();
  for (const [k, list] of Object.entries(C.PARTS)) for (const v of list) { live.apply({ ...C.DEFAULT, [k]: v }); live.update(0.5, 6); assert.ok(count() > 3, `${k}: ${v}`); }
  live.apply(C.DEFAULT); assert.equal(count(), before);
});

test('a disposed clay is let go, and boils again if it comes back', () => {
  const m = kit.clay(0xff0000), seed = () => m.userData.clay.uClaySeed.value;
  kit.boil(5); assert.equal(seed(), 5);
  m.dispose(); kit.boil(9); assert.equal(seed(), 5);
  m.onBeforeCompile({ uniforms: {}, vertexShader: '', fragmentShader: '' }); kit.boil(9); assert.equal(seed(), 9);
});

test('the loop closes', () => {
  const { live } = build({ legs: 'arms' });
  live.update(0, 0); const a = poseOf(live.root); live.update(C.meta.seconds, 0); const b = poseOf(live.root);
  a.forEach((v, i) => close(b[i], v, 1e-6, `matrix element ${i}`));
});

test('the site goes together, and its pages find every file they name', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'clay-site-'));
  try {
    execFileSync(process.execPath, [path.join(repo, 'site/build.mjs'), out]);
    const missing = [];
    const files = fs.readdirSync(out, { recursive: true }).filter((f) => /\.(html|js)$/.test(f) && !f.includes('vendor'));
    for (const f of files) {
      const text = fs.readFileSync(path.join(out, f), 'utf8');
      const names = f.endsWith('.html') ? [...text.matchAll(/(?:href|src|poster)="(?![a-z]+:)([^"#$]+)[^"]*"/g)] : [...text.matchAll(/(?:from |import\()'(\.[^']+)'/g)];
      for (const [, name] of names) { const to = path.join(out, path.dirname(f), name.replace(/[?&].*/, '')); if (!fs.existsSync(to)) missing.push(`${f}: ${name}`); }
    }
    assert.deepEqual(missing, []);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});
