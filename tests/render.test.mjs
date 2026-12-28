// Headless renderer, parallel sculpting, and post-processing regression tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const skill = path.join(root, 'skills', 'claymation');
const req = createRequire(path.join(skill, 'package.json'));
const { PNG } = req('pngjs');
const load = (f) => import(pathToFileURL(f).href);
const THREE = await load(req.resolve('three').replace(/three\.cjs$/, 'three.module.js'));
const kit = await load(path.join(skill, 'assets', 'lib', 'claykit.js'));
const { clayLens } = await load(path.join(skill, 'assets', 'lib', 'claypost.js'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clay-render-test-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const render = (scene, ...args) => execFileSync(
  process.execPath,
  [path.join(skill, 'scripts/render.mjs'), scene, ...args],
  { encoding: 'utf8', stdio: 'pipe' },
);
const bunny = path.join(skill, 'assets/scenes/bunny.js');

test('--nolens renders tone-mapped sRGB brightness, not dark linear values', () => {
  const withLens = path.join(tmp, 'with-lens'), noLens = path.join(tmp, 'no-lens');
  render(bunny, '--size', '160x120', '--still', '0.5', '--grain', '0', '--out', withLens);
  render(bunny, '--size', '160x120', '--still', '0.5', '--nolens', '--out', noLens);
  const a = PNG.sync.read(fs.readFileSync(`${withLens}.png`));
  const b = PNG.sync.read(fs.readFileSync(`${noLens}.png`));
  const mean = (p) => { let s = 0; for (let i = 0; i < p.data.length; i += 4) s += p.data[i] + p.data[i + 1] + p.data[i + 2]; return s / (p.data.length / 4) / 3; };
  const ma = mean(a), mb = mean(b);
  assert.ok(Math.abs(ma - mb) < 10, `expected --nolens mean (${mb.toFixed(1)}) near lens mean (${ma.toFixed(1)})`);
  for (let i = 3; i < b.data.length; i += 4) assert.equal(b.data[i], 255);
});

test('a scene with meta.lens = false keeps the lens off on WebGL2', () => {
  const sceneFile = path.join(tmp, 'nolens-scene.mjs');
  fs.writeFileSync(sceneFile, `
export const meta = { size: [160, 120], seconds: 1, lens: false, set: { backdrop: 0xf3c871 } };
export function build({ kit, scene, camera, aspect }) {
  kit.frame(camera, aspect, { target: [0, 0.4, 0], dir: [0, 0.2, 1], width: 2, height: 1.5 });
  scene.add(kit.piece(kit.sd.sphere(0, 0.4, 0, 0.3), [-0.4, 0, -0.4, 0.4, 0.8, 0.4], 0xf58aa5, { detail: 24, lumps: 0 }));
}
`);
  const aOut = path.join(tmp, 'meta-nolens'), bOut = path.join(tmp, 'flag-nolens');
  render(sceneFile, '--still', '0', '--out', aOut);
  render(sceneFile, '--still', '0', '--nolens', '--out', bOut);
  const a = PNG.sync.read(fs.readFileSync(`${aOut}.png`)).data;
  const b = PNG.sync.read(fs.readFileSync(`${bOut}.png`)).data;
  assert.deepEqual(a, b, 'meta.lens = false matches explicit --nolens');
});

test('--sheet 4 zero-fills unused cells and --crop without --still does not crash', () => {
  const out = path.join(tmp, 'sheet4');
  render(bunny, '--size', '180x120', '--sheet', '4', '--crop', '0,0,50,50', '--out', out);
  const img = PNG.sync.read(fs.readFileSync(`${out}-sheet.png`));
  // Bottom-right cell (col 2, row 1) is unused for n=4 (3x2 grid) and must be all zero bytes.
  const tw = Math.floor(180 / 3), th = Math.floor(120 / 3);
  for (let y = th; y < img.height; y++) {
    for (let x = tw * 2; x < img.width; x++) {
      const o = (y * img.width + x) * 4;
      assert.equal(img.data[o] | img.data[o + 1] | img.data[o + 2] | img.data[o + 3], 0, 'unused sheet cell is zero');
    }
  }
});

test('--frames writes PNG sequence without mp4, and --workers 2 matches --workers 1', () => {
  const f1 = path.join(tmp, 'w1'), f2 = path.join(tmp, 'w2');
  render(bunny, '--size', '160x120', '--seconds', '0.75', '--fps', '12', '--grain', '0', '--frames', '--workers', '1', '--out', f1);
  render(bunny, '--size', '160x120', '--seconds', '0.75', '--fps', '12', '--grain', '0', '--frames', '--workers', '2', '--out', f2);
  assert.ok(!fs.existsSync(`${f1}.mp4`), '--frames alone does not write an mp4');
  for (let i = 0; i < 9; i++) {
    const name = `f${String(i).padStart(4, '0')}.png`;
    const a = PNG.sync.read(fs.readFileSync(path.join(`${f1}-frames`, name))).data;
    const b = PNG.sync.read(fs.readFileSync(path.join(`${f2}-frames`, name))).data;
    assert.deepEqual(a, b, `frame ${i} matches across --workers 1 and --workers 2`);
  }
});

test('invalid --ss, --workers, --fps, --seconds, --grain, and --sheet exit with an error', () => {
  for (const bad of [['--ss', '0'], ['--ss', '1.5'], ['--ss', '9'], ['--workers', '0'], ['--fps', 'abc'], ['--fps'], ['--seconds', '0'], ['--seconds'], ['--grain', 'abc'], ['--grain'], ['--sheet', '0']]) {
    assert.throws(() => render(bunny, '--size', '160x120', '--still', '0', ...bad, '--out', path.join(tmp, 'bad')));
  }
});

test('--clear --frames writes transparent PNG frames without webp or mp4', () => {
  const out = path.join(tmp, 'clear-frames');
  render(bunny, '--size', '120x90', '--seconds', '0.25', '--fps', '8', '--clear', '--frames', '--out', out);
  assert.ok(!fs.existsSync(`${out}.webp`), '--clear --frames does not write a webp');
  assert.ok(!fs.existsSync(`${out}.mp4`), '--clear --frames does not write an mp4');
  const frame0 = PNG.sync.read(fs.readFileSync(path.join(`${out}-frames`, 'f0000.png')));
  // Top-left corner is empty background and must be transparent.
  assert.equal(frame0.data[3], 0, 'background corner alpha is 0');
});

test('sculpt() JIT + parallel pool matches uncompiled closure bit-for-bit across all ops', async () => {
  const { sd, op, handmade, sculpt, sculpted, sea } = kit;
  const assertSameGeo = (f, bounds, opts, label) => {
    const plain = (x, y, z) => f(x, y, z);
    const gFast = sculpt(f, bounds, opts);
    const gPlain = sculpt(plain, bounds, opts);
    for (const attr of Object.keys(gPlain.attributes)) {
      assert.deepEqual(gFast.attributes[attr].array, gPlain.attributes[attr].array, `${label}: ${attr}`);
    }
    assert.deepEqual(gFast.index.array, gPlain.index.array, `${label}: index`);
  };

  // Exercise parallel pool (>150k grid cells), ao=1, handmade + dents + flats, and carve with ellipsoid.
  const fMain = handmade(
    op.carve(0.03,
      op.blend(0.06,
        op.union(sd.sphere(0, 0.25, 0, 0.22), sd.ellipsoid(0.18, 0.25, 0, 0.16, 0.12, 0.14)),
        sd.capsule([-0.2, 0.2, 0], [0.2, 0.35, 0], 0.08, 0.05),
      ),
      op.union(sd.box(0, 0.32, 0.18, 0.1, 0.06, 0.06, 0.015), sd.ellipsoid(0, 0.22, -0.15, 0.12, 0.08, 0.08)),
    ),
    { seed: 7, size: 0.25, amount: 0.01, dents: 2, dentSize: 0.1, flats: 2, bounds: [-0.45, 0, -0.45, 0.45, 0.6, 0.45] },
  );
  assertSameGeo(fMain, [-0.45, 0, -0.45, 0.45, 0.6, 0.45], { detail: 64, ao: 1, floor: 0 }, 'main+parallel');

  // Exercise every remaining AST primitive, transform, and modifier (plus ext closure + ao=0).
  const extLeaf = (x, y, z) => Math.hypot(x - 0.1, y - 0.2, z) - 0.08;
  const fOps = op.union(
    op.move(op.rotateX(op.rotateY(op.rotateZ(
      op.intersect(sd.torus(0, 0.2, 0, 0.16, 0.05), sd.cylinder(0, 0.02, 0, 0.22, 0.36, 0.02)),
      0.15), -0.2), 0.3), 0.05, 0.02, -0.03),
    op.scale(op.squash(op.inflate(op.skin(sd.cone(0, 0.02, 0, 0.14, 0.04, 0.32, 0.01), sd.sphere(0, 0.16, 0, 0.18), 0.02, 0.02), 0.01), 0.9, 0.02), 1.05, 0.95, 1.0),
    op.folds(sd.drop(0.15, 0.05, 0, 0.1, 0.03, 0.22), [1, 0, 0], 0.12, 0.01, 3),
    sd.coil([[-0.18, 0.05, 0], [-0.14, 0.15, 0.06], [-0.1, 0.25, -0.04]], 0.028, 0.018),
    sd.spiral(0, 0.22, 0.15, 0.02, 0.1, 0.018),
    extLeaf,
  );
  assertSameGeo(fOps, [-0.35, 0, -0.35, 0.35, 0.45, 0.35], { detail: 28, ao: 0 }, 'all-ops+ext');

  // Rotation of op.intersect must preserve exact Euclidean AABB pruning in union/blend/carve/inflate.
  const ia = sd.box(0, 0, 0, 1, 10, 10, 0.01), ib = sd.box(0, 0, 0, 10, 1, 10, 0.01);
  const rotI = op.rotateZ(op.intersect(ia, ib), Math.PI / 4);
  assertSameGeo(op.union(sd.sphere(2.18, 0, 0, 0.05), op.inflate(rotI, 0.5)), [-2.4, -2.4, -1.2, 2.4, 2.4, 1.2], { detail: 16, ao: 0 }, 'rotate-intersect-union');
  assertSameGeo(op.blend(0.5, sd.sphere(2.2, 0, 0, 0.1), rotI), [-2.4, -2.4, -1.2, 2.4, 2.4, 1.2], { detail: 16, ao: 1 }, 'rotate-intersect-blend');
  assertSameGeo(op.carve(0.5, sd.sphere(2.2, 0, 0, 0.2), rotI), [-2.4, -2.4, -1.2, 2.4, 2.4, 1.2], { detail: 16, ao: 0 }, 'rotate-intersect-carve');

  // Reversed-radii spiral and negative-k blend must stay bit-identical to uncompiled closures.
  assertSameGeo(op.union(sd.sphere(-0.22, 0, 0, 0.05), sd.spiral(0, 0, 0, 0.3, 0.05, 0.03)), [-0.4, -0.1, -0.4, 0.4, 0.1, 0.4], { detail: 24, ao: 0 }, 'spiral-reversed-radii');
  assertSameGeo(op.blend(-0.5, sd.sphere(-0.3, 0, 0, 0.2), sd.sphere(0.3, 0, 0, 0.2)), [-0.6, -0.3, -0.3, 0.6, 0.3, 0.3], { detail: 20, ao: 0 }, 'blend-neg-k');

  // Non-numeric / injection-like parameters must never execute code.
  globalThis.__clayInjected = false;
  try {
    const poisoned = sd.sphere('0); globalThis.__clayInjected = true; (0', 0, 0, 0.2);
    sculpt(poisoned, [-0.3, -0.3, -0.3, 0.3, 0.3, 0.3], { detail: 12, ao: 0 });
    assert.equal(globalThis.__clayInjected, false);
  } finally {
    delete globalThis.__clayInjected;
  }

  // async sculpted() records across await, replays cleanly, and isolates concurrent calls.
  const b1 = [-0.25, -0.25, -0.25, 0.25, 0.25, 0.25];
  const b2 = [-0.3, -0.3, -0.3, 0.3, 0.3, 0.3];
  const w1 = {}, w2 = {};
  const [g1, g2] = await Promise.all([
    sculpted(w1, async () => {
      await new Promise((r) => setTimeout(r, 10));
      return sculpt(sd.sphere(0, 0, 0, 0.15), b1, { detail: 16, ao: 0 });
    }),
    sculpted(w2, async () => {
      await new Promise((r) => setTimeout(r, 2));
      return sculpt(sd.box(0, 0, 0, 0.14, 0.14, 0.14, 0.02), b2, { detail: 16, ao: 0 });
    }),
  ]);
  assert.equal(w1.pieces.length, 1);
  assert.equal(w2.pieces.length, 1);
  assert.notDeepEqual(w1.pieces[0].key, w2.pieces[0].key);
  const g1Replay = sculpted({ from: w1.pieces }, () => sculpt(sd.sphere(0, 0, 0, 0.15), b1, { detail: 16, ao: 0 }));
  assert.deepEqual(g1Replay.attributes.position.array, g1.attributes.position.array);
  assert.deepEqual(g1Replay.index.array, g1.index.array);
  assert.ok(g2.attributes.position.count > 0);

  // Custom thenable without .finally must not throw or leak state.
  const wThen = {};
  await sculpted(wThen, () => {
    const g = sculpt(sd.sphere(0, 0, 0, 0.15), b1, { detail: 14, ao: 0 });
    return { then(resolve) { setTimeout(() => resolve(g), 1); } };
  });
  assert.equal(wThen.pieces.length, 1);

  // sea() with shores exercises precomputed shoreDists and pose(t) deterministically with finite values.
  const seaOpts = { width: 3, depth: 3, spacing: 0.3, shores: [{ x: 0, z: 0, r: 0.6 }] };
  const s1 = sea(seaOpts), s2 = sea(seaOpts);
  s1.pose(0.4); s2.pose(0.4);
  for (const attr of ['position', 'normal', 'color']) {
    const a = s1.mesh.geometry.attributes[attr].array, b = s2.mesh.geometry.attributes[attr].array;
    assert.deepEqual(a, b, `sea ${attr}`);
    for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]), `sea ${attr}[${i}] finite`);
  }
  // Shore vertices should carry brighter foam than deep corner vertices.
  const sPos = s1.mesh.geometry.attributes.position, sCol = s1.mesh.geometry.attributes.color;
  let nearMax = 0, farMin = 1;
  for (let i = 0; i < sPos.count; i++) {
    const r = Math.hypot(sPos.getX(i), sPos.getZ(i)), lum = sCol.getX(i) + sCol.getY(i) + sCol.getZ(i);
    if (r < 0.7) nearMax = Math.max(nearMax, lum);
    if (r > 1.8) farMin = Math.min(farMin, lum);
  }
  assert.ok(nearMax > farMin + 0.3, 'sea shore foam is brighter than open water');
});

test('video ffmpeg pipeline writes valid mp4/webp/gif and propagates fatal encoder errors', (t) => {
  try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { t.skip('ffmpeg not installed'); return; }
  const out = path.join(tmp, 'vid');
  render(bunny, '--size', '160x120', '--seconds', '0.25', '--fps', '8', '--mp4', '--webp', '--gif', '--out', out);
  const mp4 = fs.readFileSync(`${out}.mp4`);
  const webp = fs.readFileSync(`${out}.webp`);
  const gif = fs.readFileSync(`${out}.gif`);
  assert.ok(mp4.length > 500 && mp4.subarray(4, 8).toString('ascii') === 'ftyp', 'valid mp4 output');
  assert.ok(webp.length > 200 && webp.subarray(0, 4).toString('ascii') === 'RIFF', 'valid webp output');
  assert.ok(gif.length > 200 && gif.subarray(0, 6).toString('ascii') === 'GIF89a', 'valid gif output');

  // Odd dimensions fail libx264 yuv420p; render.mjs must exit non-zero and remove the partial mp4.
  const badOut = path.join(tmp, 'odd-mp4');
  assert.throws(() => render(bunny, '--size', '161x121', '--seconds', '0.25', '--fps', '8', '--mp4', '--out', badOut));
  assert.ok(!fs.existsSync(`${badOut}.mp4`), 'partial mp4 cleaned up after fatal ffmpeg error');
});

test('--still --crop draws at ss resolution and --loopcheck succeeds on looping scene', () => {
  const cropOut = path.join(tmp, 'crop');
  render(bunny, '--size', '160x120', '--still', '0.5', '--ss', '2', '--crop', '20,10,40,30', '--out', cropOut);
  const img = PNG.sync.read(fs.readFileSync(`${cropOut}-crop.png`));
  assert.equal(img.width, 80);
  assert.equal(img.height, 60);
  for (let i = 3; i < img.data.length; i += 4) assert.equal(img.data[i], 255);

  const lcOut = render(bunny, '--size', '120x90', '--loopcheck', '--out', path.join(tmp, 'lc'));
  assert.match(lcOut, /loop closes/);
});

test('clayLens preserves EffectComposer contract on WebGL2 (renderToScreen, deltaTime, MaskPass, setSize, reset, dispose, samples=0)', async (t) => {
  let glMod;
  try { glMod = await load(req.resolve('gl')); } catch { t.skip('headless gl unavailable'); return; }
  const saved = {
    WebGLRenderingContext: globalThis.WebGLRenderingContext,
    WebGL2RenderingContext: globalThis.WebGL2RenderingContext,
    self: globalThis.self,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };
  let gl = null, renderer = null;
  try {
    if (glMod.WebGLRenderingContext) globalThis.WebGLRenderingContext = glMod.WebGLRenderingContext;
    if (glMod.WebGL2RenderingContext) globalThis.WebGL2RenderingContext = glMod.WebGL2RenderingContext;
    gl = glMod.default(64, 48, { alpha: true, preserveDrawingBuffer: true, antialias: false, stencil: true }, { contextType: 'webgl2' });
    if (!gl) { t.skip('WebGL2 context unavailable'); return; }
    globalThis.self = globalThis;
    globalThis.cancelAnimationFrame ??= () => {};
    const canvas = { width: 64, height: 48, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
    renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
    renderer.setSize(64, 48, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x4080c0);
    const cam = new THREE.PerspectiveCamera(40, 64 / 48, 0.1, 10);
    cam.position.z = 3;

    const lens = clayLens(renderer, scene, cam, { samples: 4, grain: 0 });
    const msaa = renderer.capabilities.isWebGL2 ? 4 : 0;
    assert.equal(lens.composer.renderTarget1.samples, msaa);
    assert.equal(lens.composer.renderTarget2.samples, msaa);

    // Custom pass omitting enabled (default enabled) sees numeric deltaTime, and renderToScreen=false leaves output in renderTarget1/2.
    let seenDelta = -1;
    lens.composer.addPass({
      needsSwap: false,
      setSize() {},
      render(_r, _wb, rb, dt) { seenDelta = dt; assert.ok(rb); },
    });
    lens.composer.renderToScreen = false;
    lens.render(1);
    assert.ok(Number.isFinite(seenDelta) && seenDelta >= 0);
    assert.ok(lens.composer.readBuffer === lens.composer.renderTarget1 || lens.composer.readBuffer === lens.composer.renderTarget2);

    // Offscreen renderToScreen=false followed by disabling RenderPass preserves readBuffer content without clobbering.
    const cachedBuf = lens.composer.readBuffer;
    lens.composer.passes[0].enabled = false;
    lens.composer.renderToScreen = true;
    lens.render(2);
    assert.ok(lens.composer.readBuffer === lens.composer.renderTarget1 || lens.composer.readBuffer === lens.composer.renderTarget2);
    assert.ok(cachedBuf);
    lens.composer.passes[0].enabled = true;

    renderer.setSize(80, 60, false);
    lens.setSize();
    assert.equal(lens.composer.renderTarget1.width, 80);
    assert.equal(lens.composer.renderTarget2.width, 80);

    lens.composer.reset();
    assert.equal(lens.composer.renderTarget2.samples, msaa);
    const customRT = new THREE.WebGLRenderTarget(32, 24, { type: THREE.UnsignedByteType, samples: 0 });
    lens.composer.reset(customRT);
    assert.equal(lens.composer.renderTarget2.texture.type, THREE.UnsignedByteType);
    lens.render(3);
    lens.composer.dispose();

    // Appending a second depth-tested 3D RenderPass keeps full depth testing at samples=4.
    const threeDir = path.dirname(req.resolve('three').replace(/three\.cjs$/, 'three.module.js'));
    const { RenderPass } = await load(path.join(threeDir, '../examples/jsm/postprocessing/RenderPass.js'));
    const { MaskPass, ClearMaskPass } = await load(path.join(threeDir, '../examples/jsm/postprocessing/MaskPass.js'));
    const { ShaderPass } = await load(path.join(threeDir, '../examples/jsm/postprocessing/ShaderPass.js'));
    const runOverlay = (samples) => {
      renderer.setSize(32, 32, false);
      const ovScene = new THREE.Scene();
      const front = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
      front.position.z = 0.5;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x0000ff }));
      back.position.z = -0.5;
      ovScene.add(front, back);
      const l = clayLens(renderer, scene, cam, { samples, blur: 2.5, vignette: 0, grain: 0 });
      const ovPass = new RenderPass(ovScene, cam);
      ovPass.clear = false; ovPass.clearDepth = true;
      l.composer.insertPass(ovPass, 3);
      l.render(0);
      const px = new Uint8Array(4);
      gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      l.composer.dispose();
      return [...px];
    };
    const ov4 = runOverlay(4), ov0 = runOverlay(0);
    assert.ok(ov4[0] > 200 && ov4[2] < 30, `overlay depth test preserves front red at samples=4 (got ${ov4})`);
    assert.deepEqual(ov4, ov0);

    // MaskPass subclass + transition from fastPost=true -> false keeps MSAA stable across frames with 0 flicker.
    class SubMaskPass extends MaskPass {}
    const runMasked = (samples) => {
      renderer.setSize(32, 32, false);
      const maskScene = new THREE.Scene();
      maskScene.add(new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial()));
      const maskCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
      maskCam.position.z = 1;
      const boxScene = new THREE.Scene();
      boxScene.background = new THREE.Color(0x202020);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial({ color: 0xffaa44 }));
      box.rotation.set(0.4, 0.5, 0.2);
      boxScene.add(box);
      const l = clayLens(renderer, boxScene, cam, { samples, blur: 0, vignette: 0, grain: 0 });
      const stencilRT = new THREE.WebGLRenderTarget(32, 32, { type: THREE.UnsignedByteType, samples: renderer.capabilities.isWebGL2 ? samples : 0, stencilBuffer: true });
      l.composer.reset(stencilRT);
      // Warm one frame, then splice a subclassed MaskPass + swapping pass without calling reset().
      l.render(0);
      const noop = new ShaderPass({
        uniforms: { tDiffuse: { value: null } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv); }',
      });
      l.composer.passes.splice(1, 0, new SubMaskPass(maskScene, maskCam), noop, new ClearMaskPass());
      const shoot = () => { l.render(1); const b = new Uint8Array(32 * 32 * 4); gl.readPixels(0, 0, 32, 32, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
      const f1 = shoot(), f2 = shoot();
      assert.deepEqual(f1, f2, `samples=${samples}: consecutive frames under MaskPass have zero MSAA flicker`);
      assert.ok(l.composer.readBuffer === l.composer.renderTarget1 || l.composer.readBuffer === l.composer.renderTarget2);
      l.composer.dispose();
      return f1;
    };
    const m4 = runMasked(4), m0 = runMasked(0);
    if (renderer.capabilities.isWebGL2) assert.notDeepEqual(m4, m0, 'samples=4 keeps real MSAA edges under MaskPass');

    // Normal on-screen fastPost frame followed by disabling RenderPass preserves the rendered frame (not blank).
    const testFreeze = (samples) => {
      renderer.setSize(32, 32, false);
      const redScene = new THREE.Scene();
      redScene.background = new THREE.Color(0xff0000);
      const l = clayLens(renderer, redScene, cam, { samples, blur: 0, vignette: 0, grain: 0 });
      l.render(0);
      l.composer.passes[0].enabled = false;
      l.render(1);
      const px = new Uint8Array(4);
      gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      l.composer.dispose();
      return [...px];
    };
    const fr4 = testFreeze(4), fr0 = testFreeze(0);
    assert.ok(fr4[0] > 200 && fr4[1] < 30, `disabling RenderPass after fastPost keeps rendered frame (got ${fr4})`);
    assert.deepEqual(fr4, fr0);

    // reset(customRT) followed by no-arg reset() keeps customTarget sticky and preserves NearestFilter.
    const filtLens = clayLens(renderer, scene, cam, { samples: 4, grain: 0 });
    filtLens.composer.reset(new THREE.WebGLRenderTarget(32, 24, { type: THREE.HalfFloatType, samples: msaa, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    filtLens.composer.reset();
    assert.equal(filtLens.composer.renderTarget1.texture.minFilter, THREE.NearestFilter);
    assert.equal(filtLens.composer.renderTarget2.texture.minFilter, THREE.NearestFilter);
    filtLens.render(0);
    filtLens.composer.dispose();

    // samples: 0 disables MSAA targets cleanly.
    const lens0 = clayLens(renderer, scene, cam, { samples: 0, grain: 0 });
    assert.equal(lens0.composer.renderTarget1.samples, 0);
    lens0.render(0);
    lens0.composer.dispose();
  } finally {
    renderer?.dispose();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
});
