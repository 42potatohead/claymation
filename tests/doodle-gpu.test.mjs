// kit.doodle(strokes, { gpu: true }): the vertex shader bends the creature. It must look as the processor bends it,
// shadows, stickers and limbs included, in headless-gl's WebGL1, and whatever reads the points (picking, model export)
// must still get the bent shape.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

globalThis.self = globalThis;
const repo = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(repo, 'skills/claymation/package.json'));
const THREE = await import(pathToFileURL(require.resolve('three')).href);
const kit = await import(pathToFileURL(path.join(repo, 'skills/claymation/assets/lib/index.js')).href);

const W = 240, H = 180;
const gl = require('gl')(W, H, { preserveDrawingBuffer: true });
const canvas = { width: W, height: H, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, W / H, 0.25, 30);
camera.position.set(0.4, 1.3, 4.2); camera.lookAt(0, 0.8, 0); camera.updateMatrixWorld();
const set = kit.claySet(scene); kit.setupRenderer(renderer, set);
renderer.debug.onShaderError = (ctx, program, vs, fs) => assert.fail(ctx.getShaderInfoLog(vs) + ctx.getShaderInfoLog(fs));
after(() => gl.getExtension('STACKGL_destroy_context').destroy());

const ring = (r, n = 48, cy = 1) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI * 2; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });
const line = (...p) => p.slice(1).flatMap((q, i) => Array.from({ length: 9 }, (_, k) => [p[i][0] + (q[0] - p[i][0]) * k / 8, p[i][1] + (q[1] - p[i][1]) * k / 8]));
// Limbs pulled out of the body, a hat, a bow on a waving arm and a finger mark.
const pulled = (gpu) => {
  const d = kit.doodle([{ points: ring(0.5, 48, 0.75), color: 0xd9472f }], { seed: 5, gpu });
  d.pull([[-0.4, 0.85], [-0.75, 1.05], [-0.95, 1.3]], true); d.pull([[0.4, 0.85], [0.75, 1.05], [0.95, 1.3]], true);
  d.pull([[-0.2, 0.32], [-0.22, -0.05]], true); d.pull([[0.2, 0.32], [0.22, -0.05]], true);
  d.stick({ sticker: 'tophat', ...kit.fitting(d, 'tophat') }); d.stick({ sticker: 'bow', at: [0.8, 1.2], size: 0.25 });
  d.mark({ r: 0.1, depth: 0.032, path: [{ p: [0.25, 0.55, +d.top(0.25, 0.55).toFixed(3)], n: [0, 0, 1] }] });
  return d;
};
// Arms and legs drawn as lines of their own, a star on one arm and a mouth that was drawn.
const drawn = (gpu) => {
  const d = kit.doodle([
    { points: ring(0.45, 48, 0.85), color: 0x3b84cc },
    { points: line([-0.38, 0.95], [-0.7, 1.15], [-0.9, 1.4]) }, { points: line([0.38, 0.95], [0.7, 1.15], [0.9, 1.4]) },
    { points: line([-0.18, 0.45], [-0.22, 0.02]) }, { points: line([0.18, 0.45], [0.22, 0.02]) },
  ], { seed: 4, gpu });
  d.stick({ sticker: 'star', at: [0.72, 1.17], size: 0.2 });
  return d;
};
const POSES = [{}, { squash: 0.8, bend: 0.35, twist: 0.3 }, { sway: 0.9, squash: 1.1 }, { step: 1, lift: 1, sway: -0.5 }, { step: -0.7, lift: -1, bend: -0.2 }, { ripple: 0.1, phase: 1.3, swell: 0.7 }];

const draw = (d, pose) => {
  scene.add(d.group); if (pose) d.pose(pose); kit.boil(3); renderer.render(scene, camera);
  const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); scene.remove(d.group); return px;
};
// Mean channel error out of 255, and the share of pixels off by more than a little (an outline that moved by one).
const compare = (a, b) => { let sum = 0, off = 0; for (let i = 0; i < a.length; i += 4) { let worst = 0; for (let k = 0; k < 3; k++) { const e = Math.abs(a[i + k] - b[i + k]); sum += e; worst = Math.max(worst, e); } if (worst > 40) off++; } return { mean: sum / (a.length * 0.75), off: off / (a.length / 4) }; };
const meshes = (d) => [...d.pieces.map((p) => p.mesh), ...d.stuck.flatMap((s) => s.lumps.map((l) => l.mesh)), ...Object.values(d.mouths).map((m) => m.mesh)];

const cpuPulled = pulled(false), gpuPulled = pulled(true), cpuDrawn = drawn(false), gpuDrawn = drawn(true);

// The graphics card works in single precision and a software one (SwiftShader, as on CI) with rougher sines, so the
// two pictures differ a little at outlines and shadow edges: a mean of up to 0.02 on Metal and 0.17 in SwiftShader, with
// at most 0.1% of the pixels off. Any of bend, twist, sway or ripple off by 0.05 gives a mean of 0.5 or more and 0.37%.
test('the shader bends a creature as the processor does, shadows, stickers, marks and limbs included', () => {
  for (const [name, cpu, gpu] of [['pulled', cpuPulled, gpuPulled], ['drawn', cpuDrawn, gpuDrawn]]) for (const pose of POSES) {
    const { mean, off } = compare(draw(cpu, pose), draw(gpu, pose));
    assert.ok(mean < 0.3 && off < 0.0025, `${name} ${JSON.stringify(pose)}: mean ${mean.toFixed(3)}, ${(off * 100).toFixed(2)}% of pixels off`);
    gpu.eyes.forEach((e, i) => assert.ok(e.group.position.distanceTo(cpu.eyes[i].group.position) < 1e-9, 'the eyes are where the processor puts them'));
  }
});

test('the shadow is cast by the bent shape, not the one at rest', () => {
  const pose = { squash: 0.8, bend: 0.35, twist: 0.3 }, want = draw(cpuPulled, pose), kept = [];
  gpuPulled.group.traverse((o) => { if (o.customDepthMaterial) { kept.push([o, o.customDepthMaterial]); o.customDepthMaterial = undefined; } });
  const flat = compare(want, draw(gpuPulled, pose)).mean;
  for (const [o, m] of kept) o.customDepthMaterial = m;
  const bent = compare(want, draw(gpuPulled, pose)).mean;
  assert.ok(kept.length > 5 && flat > 0.3 && bent < flat / 5, `without its own shadow pass ${flat.toFixed(3)}, with ${bent.toFixed(3)}`);
});

test('every creature bends with the same few shader programs', () => {
  draw(gpuPulled, { sway: 0.4 }); draw(gpuDrawn, { sway: 0.4 });
  const before = renderer.info.programs.length, d = drawn(true);
  draw(d, { sway: 0.4, bend: 0.2 }); assert.equal(renderer.info.programs.length, before); d.dispose();
});

test('a pose sends nothing new to the graphics card, only on the processor does it', () => {
  const versions = (d) => meshes(d).flatMap((m) => [m.geometry.attributes.position.version, m.geometry.attributes.normal.version]).join();
  const life = (d) => kit.alive(d, { seed: 3 }), g = life(gpuPulled), c = life(cpuPulled);
  g.step(); c.step(); const was = [versions(gpuPulled), versions(cpuPulled)];
  for (let i = 0; i < 60; i++) { g.step(); c.step(); }
  assert.equal(versions(gpuPulled), was[0]); assert.notEqual(versions(cpuPulled), was[1]);
});

test('its bounds hold every point it is bent to, without being much bigger', () => {
  const p = new THREE.Vector3();
  const wild = { squash: 0.6, bend: -1.2, twist: -0.9, sway: 1, step: 1, lift: 2, ripple: -0.2, phase: 4 };
  for (const [cpu, gpu] of [[cpuPulled, gpuPulled], [cpuDrawn, gpuDrawn]]) for (const pose of [...POSES, wild]) {
    cpu.pose(pose); gpu.pose(pose);
    meshes(cpu).forEach((m, i) => {
      if (!m.visible) return;
      const ball = meshes(gpu)[i].geometry.boundingSphere, a = m.geometry.attributes.position, what = `${m.userData.piece?.kind ?? 'a sticker'} in ${JSON.stringify(pose)}`;
      for (let k = 0; k < a.count; k++) assert.ok(ball.distanceToPoint(p.fromBufferAttribute(a, k)) <= 1e-4, `a point of ${what} is outside its bounds`);
      // The processor's own bounds are a box round the bent points: anything far bigger culls and picks for nothing.
      if (pose !== wild) assert.ok(ball.radius < m.geometry.boundingSphere.radius * 2, `bounds of ${ball.radius.toFixed(3)} for ${what}, ${m.geometry.boundingSphere.radius.toFixed(3)} on the processor`);
    });
  }
});

test('picking finds the bent clay, and the next pose goes back to the shader', () => {
  const pose = { squash: 0.85, bend: 0.4, twist: 0.25, sway: 0.6 }, ray = new THREE.Raycaster(), hit = (d) => { d.group.updateMatrixWorld(true); return ray.intersectObject(d.group, true)[0]; };
  cpuPulled.pose(pose); gpuPulled.pose(pose);
  const b = cpuPulled.body.mesh, at = new THREE.Vector3(), a = b.geometry.attributes;
  let best = 0; for (let i = 0; i < a.position.count; i++) if (a.normal.getZ(i) > a.normal.getZ(best)) best = i;      // a point on the front of the bent body
  b.localToWorld(at.fromBufferAttribute(a.position, best));
  ray.set(camera.position, at.clone().sub(camera.position).normalize());
  const want = hit(cpuPulled), got = hit(gpuPulled);
  assert.ok(want && got && got.point.distanceTo(want.point) < 1e-6 && got.object.userData.piece === gpuPulled.body, 'the same spot on the same piece');
  assert.deepEqual([got.face.a, got.face.b, got.face.c], [want.face.a, want.face.b, want.face.c]);
  const bend = (d) => d.body.mesh.userData.bend.u.uBendM.value.y;
  assert.equal(bend(gpuPulled), 0); assert.deepEqual(gpuPulled.body.mesh.geometry.attributes.position.array, b.geometry.attributes.position.array);
  gpuPulled.pose({ ...pose, squash: 0.9 }); assert.equal(bend(gpuPulled), 1); assert.deepEqual(gpuPulled.body.mesh.geometry.attributes.position.array, gpuPulled.body.shape);
  ray.set(camera.position, new THREE.Vector3(0, 1, 0)); assert.equal(hit(gpuPulled), undefined); assert.equal(bend(gpuPulled), 1, 'a ray that cannot reach it bends nothing');
});

test('a model export holds the bent shape, point for point', () => {
  const obj = (d, pose) => { const s = new THREE.Scene(); s.add(d.group); d.pose(pose); const o = kit.toOBJ(s).obj; s.remove(d.group); return o; };
  for (const pose of [{ squash: 0.8, bend: 0.3, twist: 0.2, sway: 0.7 }, { step: 1, lift: 1, ripple: 0.05 }]) {
    assert.equal(obj(gpuDrawn, pose), obj(cpuDrawn, pose)); assert.equal(obj(gpuPulled, pose), obj(cpuPulled, pose));
  }
});

test('a sticker still landing grows on the processor, and goes back to the shader once it has', () => {
  const [cs, gs] = [cpuPulled, gpuPulled].map((d) => d.stuck[0]), lump = gs.lumps[0], on = () => lump.mesh.userData.bend.u.uBendM.value.y;
  cs.pop = gs.pop = 1.3; cpuPulled.pose({ sway: 0.2 }); gpuPulled.pose({ sway: 0.2 });
  assert.equal(on(), 0); assert.deepEqual(lump.mesh.geometry.attributes.position.array, cs.lumps[0].mesh.geometry.attributes.position.array);
  cs.pop = gs.pop = 1; cpuPulled.pose({ sway: 0.2 }); gpuPulled.pose({ sway: 0.2 });
  assert.equal(on(), 1); assert.deepEqual(lump.mesh.geometry.attributes.position.array, lump.shape);
});

test('a finger mark gives the limbs new weights in the buffers they had, so none are left behind on the graphics card', () => {
  let live = 0; const { createBuffer, deleteBuffer } = gl;
  gl.createBuffer = function () { live++; return createBuffer.call(this); }; gl.deleteBuffer = function (b) { live--; return deleteBuffer.call(this, b); };
  try {
    const d = pulled(true); draw(d, { sway: 0.3 }); const was = live;
    for (const x of [-0.2, 0, 0.2]) { d.mark({ r: 0.08, depth: 0.03, path: [{ p: [x, 0.7, +d.top(x, 0.7).toFixed(3)], n: [0, 0, 1] }] }); draw(d, { sway: 0.3 }); }
    assert.equal(live, was, 'buffers on the graphics card after three marks');
    d.dispose();
  } finally { gl.createBuffer = createBuffer; gl.deleteBuffer = deleteBuffer; }
});

test('baking bends the mouths that are hidden too, as an animated export shows one later', () => {
  const talk = (gpu) => { const d = pulled(gpu); d.pose({ bend: 1, mouth: 'laugh' }); d.pose({ bend: 1, mouth: 'smile' }); return d; };
  const cpu = talk(false), gpu = talk(true); gpu.bake();
  assert.ok(Object.keys(gpu.mouths).length > 1 && !gpu.mouths.laugh.mesh.visible);
  for (const [name, m] of Object.entries(cpu.mouths)) assert.deepEqual(gpu.mouths[name].mesh.geometry.attributes.position.array, m.mesh.geometry.attributes.position.array, `the ${name} mouth`);
  cpu.dispose(); gpu.dispose();
});
