// A drawing that comes alive: the scene behind the front page, and what its "Copy the code" gives you.
//
//   import { drawing } from 'claymation/doodle';
//   export const { meta, build } = drawing({ who: [{ seed: 3, ops: [{ stroke: [[0, 0], [0.4, 1.2], ...], color: 'tomato' }] }] });
//
// The scene draws each line in crayon, lets it swell into clay, drops it on the table and leaves it to itself. ops are
// what was done to a creature, in order: stroke (a drawn line), limb (clay pulled out of the body) or mark (a finger
// dent or groove). Points are in world units, y up, with the table at y = 0.

export const COLORS = { tomato: 0xdb3f28, mustard: 0xf0ae27, leaf: 0x4b9a4a, sky: 0x3b84cc, plum: 0x7a4690, pink: 0xf08fa9, bone: 0xf4ebd9, liquorice: 0x2e2b30 };
export const PAPER = 0xf3ecdf;
export const colorOf = (c) => COLORS[c] ?? c;

export const SET = {
  light: [0xffeeda, 2.75, [-2.6, 3.7, 3.0], 0xf4f1ff, 0xf2dcc4, 1.55, 0xe4edff, 0.9, 1.0],
  set: { backdrop: PAPER, size: 11, pool: 0.2, lampSize: 0.11, shadowSize: 4.2 },
  lens: { vignette: 0, band: 0.42, grain: 0.02, blur: 2 },
};
const DIR = [0, 0.2, 1];
// The camera for a page or a film: the table a fifth of the way up, room above for whatever gets drawn.
export const view = (kit, camera, aspect, tall = 3.3, middle = tall * 0.33) => kit.frame(camera, aspect, aspect < 1
  ? { target: [0, middle, 0], dir: DIR, width: tall * 0.76, height: tall * 1.12, tallFov: 30 } : { target: [0, middle, 0], dir: DIR, width: tall * 0.9, height: tall });

// A line of crayon on the paper, for scenes that show the drawing being made. grow(k) shows the first part of it.
export function crayon(THREE, points, color, width = 0.075) {
  const n = points.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  let along = 0;
  points.forEach(([x, y], i) => {
    const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    if (i) along += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    const w = width / 2 * (0.85 + 0.15 * Math.sin(along * 9));
    pos.set([x + nx * w, y + ny * w, 0, x - nx * w, y - ny * w, 0], i * 6); uv.set([along, 0, along, 1], i * 4);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec2 v; varying vec2 q; void main(){ v = uv; q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c; varying vec2 v; varying vec2 q;
      float h(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ float e = 1.0 - abs(v.y * 2.0 - 1.0), n = 0.6 * h(q * 90.0) + 0.4 * h(q * 210.0); gl_FragColor = vec4(c, smoothstep(0.1, 0.5, e + 0.7 * n - 0.35)); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('; #include', ';\n        #include'),
  });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 5;
  mesh.userData.grow = (k) => g.setDrawRange(0, Math.max(0, Math.round((n - 1) * Math.min(1, k))) * 6);
  return mesh;
}

const length = (p) => p.reduce((s, [x, y], i) => s + (i ? Math.hypot(x - p[i - 1][0], y - p[i - 1][1]) : 0), 0);

// Do one thing to a creature. Strokes after the first, limbs and marks are in the creature's own space.
export function perform(d, op) {
  if (op.stroke) return d.add({ points: op.stroke, color: colorOf(op.color), local: d.pieces.length > 0 });
  if (op.limb) return d.pull(op.limb, true);
  return d.mark(op.mark);
}

// How far a new creature falls in each pose until it is on the table.
export function fall(height) { const out = []; let y = height, v = 0; while (y > 0) { v += 0.055 + height * 0.03; y = Math.max(0, y - v); out.push(y); } return out; }

// draw: show the drawing being made first. seconds: the length of the loop.
export function drawing({ who = [], draw = true, seconds = 8, tall, middle } = {}) {
  const meta = { size: [1080, 1350], fps: 12, seconds, loop: true, still: seconds * 0.55, ...SET };
  return { meta, build({ THREE, kit, scene, camera, aspect }) {
    view(kit, camera, aspect, tall, middle);
    const cast = who.map(({ seed = 1, ops }, i) => {
      const d = kit.doodle([], { seed }); ops.forEach((o) => perform(d, o));
      const low = Math.min(...ops[0].stroke.map((p) => p[1])), base = Math.max(0, low + d.foot), life = kit.alive(d, { seed, calm: true });
      // later lines were drawn in the creature's own space: put them back on the paper beside the first one
      const pens = ops.filter((o) => o.stroke).map((o, k) => {
        const line = k ? o.stroke.map(([x, y]) => [x + d.origin[0], y - d.foot + base]) : o.stroke.map(([x, y]) => [x, y - low - d.foot + base]), mesh = crayon(THREE, line, colorOf(o.color));
        return { mesh, poses: Math.round(Math.min(18, Math.max(k ? 3 : 9, length(line) * 3))) };
      });
      let at = 0; for (const p of pens) { p.from = at; at += p.poses + 1; p.mesh.visible = false; scene.add(p.mesh); }
      scene.add(d.group);
      return { d, pens, life, base, drops: fall(base), start: i * 9, strokes: at };
    });
    const ACT = ['wave', 'hop', 'dance', 'look', 'sneeze'];
    const plan = (c, k) => {                             // everything one creature does, by pose
      const born = c.strokes + 2, down = born + kit.ACTS.born.length - 1, land = down + c.drops.length;
      for (const p of c.pens) { p.mesh.visible = draw && k >= p.from && k < born + 1; p.mesh.userData.grow((k - p.from + 1) / p.poses); }
      c.d.group.visible = !draw || k >= born;
      const t = draw ? k : k + land + 6;
      c.life.at = [0, t < down ? c.base : t < land ? c.drops[t - down] : 0];
      if (t === born) c.life.play('born'); if (t === down) c.life.freeze({ squash: 1.08, sway: 0.6, look: [0, -0.6], mouth: 'oh' });
      if (t === land) { c.life.hold = null; c.life.play('drop'); }
      const since = t - land - kit.ACTS.drop.length - 3; if (since >= 0 && since % 24 === 0) c.life.play(ACT[(c.d.seed + since / 24) % ACT.length]);
      if (c.d.group.visible) c.life.step();
    };
    const frames = Math.round(seconds * 12); let at = -1;
    return { cast, update(t, frame) {                     // acts carry over from pose to pose, so a jump in time plays up to it
      const f = ((frame % frames) + frames) % frames;
      if (f <= at) { at = -1; for (const c of cast) { c.life = kit.alive(c.d, { seed: c.d.seed, calm: true }); } }
      while (at < f) { at++; for (const c of cast) plan(c, at - (draw ? c.start - 4 : 0)); }
    }, resize(a) { view(kit, camera, a, tall, middle); } };
  } };
}

const hand = (points, x, h) => points.map(([a, b]) => [x + (a - 50) / 100 * h, (97 - b) / 100 * h]);     // from a 100 x 100 sketch
const CAT = [[8, 64], [12, 40], [10, 20], [11, 7], [20, 14], [28, 20], [36, 20], [45, 12], [53, 5], [54, 20], [54, 34], [59, 47], [68, 51], [76, 48], [83, 38], [87, 28], [94, 28], [95, 37], [90, 52], [80, 62], [65, 67], [62, 80], [61, 96], [48, 96], [47, 75], [28, 75], [26, 97], [13, 96], [13, 74], [8, 65]];
const BLOB = [[50, 12], [70, 16], [84, 32], [88, 52], [82, 72], [66, 80], [48, 81], [28, 76], [16, 60], [14, 40], [24, 22], [40, 13], [49, 12]];
export const { meta, build } = drawing({ tall: 3.1, middle: 0.75, who: [
  { seed: 46, ops: [{ stroke: hand(CAT, 0.62, 1.4), color: 'tomato' }] },
  { seed: 12, ops: [{ stroke: hand(BLOB, -0.75, 1.1), color: 'sky' }, { stroke: [[-0.16, 0.12], [-0.17, -0.2]], color: 'mustard' }, { stroke: [[0.14, 0.12], [0.16, -0.2]], color: 'mustard' }] },
] });
