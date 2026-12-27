// "A small clay creature on a paper backdrop looks around, blinks, hops once and settles. Loops."
// One creature out of tens of thousands. A recipe says which: body, eyes, top, mouth, legs, pattern, colours, and the
// finger presses left in it. The home page of the site is this scene with a hand in it (site/toy/). To make a
// mascot, call creature({ ... }) with a recipe and export what it returns:
//   import { creature } from './creature.js';
//   export const { meta, build } = creature({ body: 'pear', eyes: 'big', top: 'sprout', colors: 'pea' });
//
// Every part is its own piece, sculpted once and kept, so changing one part never waits for the others.

export const PARTS = {
  body: ['pear', 'egg', 'bean', 'gumdrop', 'loaf'],
  eyes: ['big', 'beads', 'one', 'three'],
  top: ['sprout', 'round', 'floppy', 'horns', 'stalks', 'none'],
  mouth: ['smile', 'oh', 'tooth', 'wobble'],
  legs: ['feet', 'arms', 'none'],
  pattern: ['plain', 'belly', 'spots'],
};

// Sets of colours that sit well together: the body, the accent (feet, patches, inside things), the paper behind,
// and the ink for words printed on that paper.
export const COLORS = {
  tomato: [0xd9472f, 0xf2c14e, 0xf3b7a4, 0x7a1d12],
  apricot: [0xf0914a, 0xf3e4cc, 0x86b7c4, 0x173f4d],
  mustard: [0xe2b02e, 0xd9553a, 0x9fb7d8, 0x23356b],
  pea: [0x86a93c, 0xf0a9b6, 0xf2d06b, 0x5a4305],
  bottle: [0x2c7a63, 0xf0914a, 0xefc3b4, 0x6e2a1c],
  sky: [0x62a9cc, 0xf6e7cf, 0xf5a582, 0x6b1f0c],
  ultramarine: [0x3c56bd, 0xf2b33d, 0xf0b6c4, 0x7a1f3f],
  plum: [0x8a4175, 0xf0a04a, 0xb9cf9c, 0x2b4419],
  bubblegum: [0xec8ca8, 0xc93f3a, 0x9ed0c0, 0x12493d],
  bone: [0xefe0c4, 0xd9472f, 0x44689a, 0xffd46b],
  liquorice: [0x3b3440, 0xef8f9f, 0xeeb84a, 0x5c3500],
  clay: [0xb9694a, 0xf0d9b0, 0xa9c4b4, 0x23463a],
};

export const DEFAULT = { body: 'pear', eyes: 'big', top: 'sprout', mouth: 'smile', legs: 'feet', pattern: 'belly', colors: 'tomato', seed: 1, presses: [] };

// Pairs that crowd each other's space.
export function settle(r) {
  const out = { ...DEFAULT, ...r };
  for (const k of Object.keys(PARTS)) if (!PARTS[k].includes(out[k])) out[k] = DEFAULT[k];
  if (!COLORS[out.colors]) out.colors = DEFAULT.colors;
  if (out.eyes === 'one' && ['stalks', 'horns'].includes(out.top)) out.top = 'floppy';   // horns over one eye is somebody else's monster
  if (out.body === 'loaf' && out.pattern === 'belly') out.pattern = 'spots';   // no room under the mouth: it reads as a tongue
  return out;
}

export const meta = {
  size: [1280, 720], seconds: 4,
  // The key light rakes across from low on the left, so every press and print throws a little shade.
  light: [0xfff0dc, 3.1, [-4.4, 3.0, 2.2], 0xfdf3ea, 0xc9a08a, 0.95, 0xffe9d6, 1.0, 0.98], still: 0.25,
  set: { backdrop: COLORS[DEFAULT.colors][2], size: 6, pool: 0.5 },
  lens: { focus: 0.5, band: 0.34, blur: 2, vignette: 0.16, grain: 0.025 },
};

// The most presses one creature can carry.
export const PRESSES = 10;

// One smooth bump over a..b, 0 outside.
const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI) ** 2);

export function creature(recipe = {}) {
  const first = settle(recipe);
  return {
    meta: { ...meta, set: { ...meta.set, backdrop: COLORS[first.colors][2] } },
    build(ctx) {
      const { THREE, kit, scene, camera, aspect, set } = ctx;
      const { sd, op } = kit;
      const press = kit.presses(PRESSES);
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const paper = new THREE.Color(), tmp = new THREE.Color();

      let now = first;                                    // the recipe standing on the set
      const fit = (a) => kit.frame(camera, a, { target: [0, 1.02, 0], dir: [0, 0.16, 1], width: 2.4, height: 2.84, tallFov: 30, tallWidth: now.body === 'loaf' ? 2.5 : 1.95, tallHeight: 2.75, tallTarget: [0, 1.06, 0] });
      fit(aspect);
      set.key.shadow.normalBias = 0.006;                  // a small set, close up: keep each shadow touching its foot

      // ---- shapes, in the creature's own space: feet of the body at y = 0, facing +z
      const E = sd.ellipsoid;
      const BODY = {
        pear: { f: op.blend(0.34, E(0, 0.46, 0, 0.6, 0.5, 0.52), E(0, 1.02, 0, 0.4, 0.42, 0.37)), box: [-0.72, 0, -0.62, 0.72, 1.55, 0.62], face: 1.06, wide: 0.4, arm: 0.72 },
        egg: { f: E(0, 0.7, 0, 0.55, 0.78, 0.5), box: [-0.68, 0, -0.6, 0.68, 1.58, 0.6], face: 0.98, wide: 0.46, arm: 0.66 },
        bean: { f: op.blend(0.3, E(-0.1, 0.42, 0, 0.5, 0.46, 0.46), E(0.07, 1.02, 0, 0.44, 0.48, 0.41)), box: [-0.72, 0, -0.56, 0.62, 1.6, 0.56], face: 1.08, wide: 0.42, arm: 0.66, lean: 0.07 },
        gumdrop: { f: sd.cone(0, -0.06, 0, 0.68, 0.5, 1.4, 0.44), box: [-0.78, 0, -0.78, 0.78, 1.42, 0.78], face: 0.86, wide: 0.46, arm: 0.6 },
        loaf: { f: op.blend(0.2, sd.box(0, 0.42, 0, 0.74, 0.44, 0.46, 0.36), E(0, 0.6, 0.02, 0.56, 0.42, 0.44)), box: [-0.88, 0, -0.6, 0.88, 1.12, 0.62], face: 0.7, wide: 0.5, arm: 0.45 },
      };
      let B, bodyF;
      const normalAt = (p) => { const e = 0.004, f = bodyF; return V(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize(); };
      // Walk along a ray to the surface of the body.
      const hit = (from, dir) => { const p = from.clone(); for (let i = 0; i < 60; i++) { const d = bodyF(p.x, p.y, p.z); if (Math.abs(d) < 5e-4) break; p.addScaledVector(dir, d * 0.9); } return p; };
      const front = (x, y) => hit(V(x, y, 1.4), V(0, 0, -1));
      const above = (x) => hit(V(x, 2.2, -0.02), V(0, -1, 0));
      // A smooth path of points for a rolled coil.
      const curve = (pts, n = 14) => new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))).getPoints(n).map((p) => p.toArray());

      // ---- the tree: hop > lean > parts. The body squashes from its base.
      const root = new THREE.Group(), body = new THREE.Group(), feet = new THREE.Group();
      scene.add(root); root.add(feet, body);
      const slots = {}; for (const k of ['body', 'eyes', 'top', 'mouth', 'arms', 'pattern']) { slots[k] = new THREE.Group(); slots[k].userData.part = k; body.add(slots[k]); }
      slots.legs = feet; feet.userData.part = 'legs';
      const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { k: { value: 0.6 } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
        vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 u; uniform float k; void main(){ float r = length(u); gl_FragColor = vec4(0.13, 0.06, 0.04, k * pow(clamp(1.0 - r, 0.0, 1.0), 1.7)); }',
      }));
      shade.position.y = 0.006; scene.add(shade);

      const skin = { prints: 1, scale: 3.1, detail: 2.3, grip: 0.62, shine: 0.22, tint: 0.8, wax: 0.35, boil: 0.0035 };
      const tone = { body: [], accent: [], lid: [] };           // materials to recolour in place
      const clear = (g) => { for (const c of [...g.children]) { g.remove(c); c.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.dispose(); for (const l of Object.values(tone)) { const i = l.indexOf(o.material); if (i >= 0) l.splice(i, 1); } } }); } };
      const mk = (f, box, who, opts = {}) => {
        const { material, ...rest } = opts;
        const m = kit.piece(f, box, 0xffffff, { seed: now.seed + (opts.seed ?? 0), detail: 40, floor: null, ...rest, material: { ...skin, ...(rest.pressed ? { press } : {}), ...material } });
        if (tone[who]) tone[who].push(m.material); else m.material.color.set(who);
        return m;
      };
      const mirror = (m) => { const c = m.clone(); c.scale.x = -1; return c; };

      let eyes = [], tops = [], arms = [];
      const mouthY = () => B.face - (now.eyes === 'one' ? 0.31 : now.eyes === 'big' ? 0.235 : 0.2);
      const make = {
        body() {
          B = BODY[now.body]; bodyF = B.f;
          slots.body.add(mk(bodyF, B.box, 'body', { seed: 1, flats: 30, dents: 7, lumps: 1.5, floor: 0, pressed: true, detail: 38 }));
        },
        pattern() {
          if (now.pattern === 'belly') {
            // from just above the feet to just under the mouth
            const top = mouthY() - 0.1, low = 0.05, h = Math.min(B.wide * 0.8, (top - low) / 2), c = front(B.lean ? -0.06 : 0, top - h), w = Math.min(Math.max(B.wide * 0.8, h * 0.95), h * 1.5);
            slots.pattern.add(mk(op.skin(bodyF, E(c.x, c.y, c.z, w, h, 0.3), 0.026, 0.03), [c.x - w - 0.05, Math.max(0, c.y - h - 0.05), 0, c.x + w + 0.05, c.y + h + 0.05, 0.8], 'accent', { seed: 2, lumps: 0.6, dents: 1, pressed: true, material: { lift: 0.022 } }));
          } else if (now.pattern === 'spots') {
            const spots = [], low = mouthY() - 0.17, q = (i) => 0.5 + 0.5 * Math.sin(now.seed * 2.3 + i * 4.1);
            // three where they are sure to be seen, low and to the sides of the mouth, then a scatter round the back
            for (const [i, x] of [-0.29, 0.24, 0.4].entries()) { const p = front((B.lean ?? 0) + x + 0.05 * q(i), Math.max(0.13, low - 0.1 * q(i + 3) + (i === 2 ? 0.16 : 0))); if (p) spots.push(sd.sphere(p.x, p.y, p.z, 0.062 + 0.045 * q(i + 6))); }
            for (let i = 0; i < 9; i++) {
              const a = i * 2.4 + now.seed, y = B.box[4] * (0.14 + 0.72 * ((i * 0.618 + 0.13) % 1)), r = 0.07 + 0.055 * ((i * 0.37 + now.seed * 0.21) % 1);
              const d = V(Math.sin(a), 0, Math.cos(a)), p = hit(V(d.x * 1.4, y, d.z * 1.4), d.clone().negate());
              if (p.z > 0.1 && p.y > B.face - 0.45 && Math.abs(p.x) < B.wide) continue;      // keep the face clear
              spots.push(sd.sphere(p.x, p.y, p.z, r));
            }
            slots.pattern.add(mk(op.skin(bodyF, op.union(...spots), 0.022, 0.025), B.box, 'accent', { seed: 2, lumps: 0.5, dents: 0, pressed: true, detail: 34, material: { lift: 0.022 } }));
          }
        },
        eyes() {
          eyes = [];
          const s = 1 + 0.05 * Math.sin(now.seed * 7);
          const spec = {
            big: [[-0.155, 0, 0.145 * s], [0.155, 0.012, 0.145 / s]], beads: [[-0.13, 0, 0.062 * s], [0.13, 0.008, 0.062 / s]],
            one: [[0, 0.02, 0.215]], three: [[-0.21, -0.02, 0.1], [0.02, 0.075, 0.135], [0.24, -0.03, 0.085]],
          }[now.eyes];
          const cx = B.lean ?? 0;
          for (const [x, y, r] of spec) {
            const p = front(cx + x, B.face + y), n = normalAt(p), g = new THREE.Group(), ball = new THREE.Group(), bead = now.eyes === 'beads';
            g.position.copy(p).addScaledVector(n, bead ? r * 0.25 : -r * 0.18); g.rotation.y = n.x * 0.35; g.rotation.x = -n.y * 0.3;
            if (bead) ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), kit.bead(0x17110f)));
            else {
              ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), kit.clay(0xfbf5ea, { detail: 0.25, prints: 0, boil: 0.0006, shine: 1, tint: 0.1 })));
              const pr = r * 0.56, pupil = new THREE.Mesh(new THREE.SphereGeometry(pr, 28, 20), kit.bead(0x17110f));
              pupil.position.z = r - pr * 0.5; pupil.scale.z = 0.62; ball.add(pupil);
            }
            // The window reflected in the eye. It stays put while the eye turns, as a real reflection does.
            const glint = new THREE.Mesh(new THREE.SphereGeometry(r * (bead ? 0.2 : 0.13), 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
            glint.position.set(-r * 0.3, r * 0.36, r * (bead ? 0.86 : 1.08)); glint.scale.z = 0.4;
            g.add(ball, glint);
            const lids = [];
            if (!bead) for (const up of [1, -1]) {
              const m = kit.clay(0xffffff, { ...skin, detail: 0.7, prints: 0, boil: 0.001 }); tone.lid.push(m);
              const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.13, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), m);
              m.side = THREE.DoubleSide; const h = new THREE.Group(); h.add(lid); if (up < 0) lid.rotation.x = Math.PI; g.add(h); lids.push(h);
            }
            // the line a shut eye makes, a crease pressed where the lids meet
            const crease = new THREE.Mesh(new THREE.TorusGeometry(r * 1.13, r * 0.055 + 0.004, 8, 28, 2.3), kit.clay(0x3a1a18, { prints: 0, detail: 0.3, boil: 0 }));
            crease.rotation.set(Math.PI / 2 + 0.06, 0, Math.PI / 2 - 1.15); crease.visible = false; if (!bead) g.add(crease);
            g.traverse((o) => { if (o.isMesh && o !== glint) o.castShadow = o.receiveShadow = true; });
            slots.eyes.add(g); eyes.push({ g, ball, lids, glint, crease, r, bead });
          }
        },
        mouth() {
          const y = mouthY(), cx = (B.lean ?? 0) * 0.8, dark = 0x3a1a18, line3 = now.colors === 'liquorice' ? 'accent' : dark;
          const line = (fn, w, n = 9) => curve(Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1, p = front(cx + u * w, y + fn(u)); return p.addScaledVector(normalAt(p), 0.002); }), 18);
          const near = (w, h) => { const p = front(cx, y); return [cx - w, y - h, p.z - 0.16, cx + w, y + h, p.z + 0.1]; };
          const o = { lumps: 0.25, dents: 0, detail: 90, pressed: true, material: { prints: 0, detail: 0.6, tint: 0.2 } };
          if (now.mouth === 'oh') {
            const p = front(cx, y - 0.01), n = normalAt(p);
            const m = mk(op.skin(bodyF, E(p.x, p.y, p.z, 0.058, 0.07, 0.1), 0.012, 0.012), near(0.12, 0.13), dark, o); m.position.addScaledVector(n, 0.004); slots.mouth.add(m);
            slots.mouth.add(mk(op.skin(bodyF, E(p.x, p.y - 0.035, p.z, 0.034, 0.026, 0.1), 0.02, 0.01), near(0.12, 0.13), 0xd9576a, { ...o, seed: 3 }));
          } else {
            const shape = { smile: (u) => 0.055 * (u * u - 0.5), tooth: (u) => 0.03 * (u * u - 0.5), wobble: (u) => 0.022 * Math.sin(u * 8.2) }[now.mouth];
            slots.mouth.add(mk(sd.coil(line(shape, now.mouth === 'smile' ? 0.115 : 0.125), 0.0165), near(0.18, 0.11), line3, o));
            if (now.mouth === 'tooth') { const p = front(cx + 0.045, y - 0.045); slots.mouth.add(mk(op.rotateZ(sd.box(0, 0, 0, 0.029, 0.036, 0.018, 0.013), 0.06), [-0.05, -0.055, -0.035, 0.05, 0.055, 0.035], 0xfbf3e2, { ...o, seed: 5, pressed: false })); slots.mouth.children.at(-1).position.copy(p).add(V(0, 0, 0.012)); }
          }
        },
        top() {
          tops = [];
          const cx = B.lean ?? 0;
          const at = (x, piece, side = 1) => { const p = above(cx + x), n = normalAt(p), g = new THREE.Group(); g.position.copy(p).addScaledVector(n, -0.05); g.add(piece); g.userData.side = side; slots.top.add(g); tops.push(g); return n; };
          const t = now.top, w = B.wide;
          if (t === 'round') {
            const ear = () => mk(op.blend(0.06, E(0, 0.13, 0, 0.165, 0.165, 0.085), E(0, 0.0, 0, 0.12, 0.07, 0.09)), [-0.2, -0.09, -0.13, 0.2, 0.33, 0.13], 'body', { seed: 10, flats: 7, lumps: 0.6 });
            const inner = () => { const m = mk(E(0, 0.14, 0.066, 0.1, 0.1, 0.034), [-0.13, 0.01, 0, 0.13, 0.27, 0.13], 'accent', { seed: 11, lumps: 0.4 }); return m; };
            for (const s of [-1, 1]) { const g = new THREE.Group(); g.add(ear(), inner()); g.rotation.z = -s * 0.42; at(s * w * 0.72, g, s); }
          } else if (t === 'floppy') {
            const pts = curve([[0, -0.03, 0], [0.05, 0.16, 0], [0.19, 0.24, 0.01], [0.31, 0.1, 0.03], [0.35, -0.12, 0.05]], 16);
            const parts = pts.slice(0, -1).map((p, i) => { const u = i / 15; return op.move(op.scale(sd.sphere(0, 0, 0, 1), 0.068 + 0.045 * u, 0.075 + 0.045 * u, 0.05 + 0.012 * u), ...p); });
            for (const s of [-1, 1]) { const m = mk(op.blend(0.05, ...parts), [-0.15, -0.32, -0.1, 0.52, 0.38, 0.16], 'body', { seed: 12 + s, flats: 6, lumps: 0.5 }); const g = new THREE.Group(); g.add(m); g.scale.x = s; at(s * w * 0.5, g, s); }
          } else if (t === 'horns') {
            for (const s of [-1, 1]) { const m = mk(op.blend(0.05, sd.coil(curve([[0, -0.03, 0], [0.045, 0.1, 0], [0.05, 0.2, 0.0], [0.01, 0.29, 0.01]], 10), 0.09, 0.022), E(0, -0.01, 0, 0.11, 0.05, 0.1)), [-0.14, -0.09, -0.13, 0.17, 0.34, 0.13], 'accent', { seed: 14 + s, lumps: 0.5, detail: 60 }); const g = new THREE.Group(); g.add(m); g.scale.x = s; g.rotation.z = -s * 0.25; at(s * w * 0.62, g, s); }
          } else if (t === 'sprout') {
            const g = new THREE.Group();
            g.add(mk(op.blend(0.04, sd.coil(curve([[0, -0.03, 0], [0.015, 0.1, 0], [-0.012, 0.21, 0], [0, 0.27, 0]], 10), 0.036, 0.026), E(0, 0, 0, 0.085, 0.045, 0.085)), [-0.11, -0.07, -0.11, 0.11, 0.32, 0.11], 0x5f8f3a, { seed: 16, lumps: 0.4, detail: 70 }));
            for (const s of [-1, 1]) { const l = mk(op.carve(0.012, op.blend(0.05, E(0.15, 0.0, 0, 0.13, 0.034, 0.085), sd.capsule([0, -0.01, 0], [0.28, 0.02, 0], 0.024, 0.014)), sd.capsule([0.05, 0.045, 0], [0.24, 0.045, 0], 0.012)), [-0.05, -0.07, -0.11, 0.32, 0.07, 0.11], s < 0 ? 0x86b24a : 0x78a542, { seed: 17 + s, lumps: 0.3, dents: 0, detail: 90 }); const h = new THREE.Group(); h.add(l); h.position.y = 0.255; h.rotation.set(0.55, s < 0 ? Math.PI : 0, s < 0 ? 0.42 : 0.62, 'YXZ'); h.scale.setScalar(s < 0 ? 1.12 : 0.92); g.add(h); }
            at(0, g);
          } else if (t === 'stalks') {
            for (const s of [-1, 1]) { const g = new THREE.Group(); g.add(mk(op.blend(0.05, sd.coil(curve([[0, -0.03, 0], [0.02, 0.12, 0], [0.075, 0.27, 0]], 10), 0.042, 0.03), E(0, -0.01, 0, 0.085, 0.045, 0.085)), [-0.12, -0.08, -0.12, 0.14, 0.32, 0.12], 'body', { seed: 19 + s, lumps: 0.4, detail: 60 }), mk(sd.sphere(0.085, 0.32, 0, 0.082), [-0.02, 0.22, -0.11, 0.19, 0.43, 0.11], 'accent', { seed: 21, flats: 6, lumps: 0.6, detail: 70 })); g.scale.x = s; at(s * w * 0.4, g, s); }
          }
        },
        legs() {
          clear(slots.arms); arms = [];
          const x = B.box[3] * 0.4, z = 0.16;
          if (now.legs !== 'none') for (const s of [-1, 1]) {
            const f = mk(op.blend(0.05, E(0, 0.055, 0.07, 0.165, 0.105, 0.215), sd.capsule([0, 0.08, -0.02], [0, 0.26, -0.06], 0.1, 0.11)), [-0.2, 0, -0.24, 0.2, 0.4, 0.32], 'accent', { seed: 24 + s, lumps: 0.9, dents: 1, floor: 0 });
            const g = new THREE.Group(); g.add(f); g.position.set(s * x, 0, z); g.rotation.y = s * 0.22; feet.add(g);
          }
          if (now.legs === 'arms') for (const s of [-1, 1]) {
            const p = hit(V(s * 1.5, B.arm, 0.08), V(-s, 0, 0)), m = mk(op.blend(0.04, sd.sphere(0, 0, 0, 0.082), sd.coil(curve([[0, 0, 0], [0.09, -0.05, 0.03], [0.17, -0.2, 0.08], [0.16, -0.33, 0.13]], 12), 0.07, 0.05), E(0.155, -0.37, 0.14, 0.078, 0.078, 0.07), sd.capsule([0.13, -0.37, 0.16], [0.07, -0.34, 0.2], 0.032)), [-0.26, -0.48, -0.12, 0.27, 0.12, 0.27], 'body', { seed: 27 + s, lumps: 0.6 });
            const g = new THREE.Group(); g.add(m); g.position.copy(p).x -= s * 0.035; g.scale.x = s; g.userData.side = s; slots.arms.add(g); arms.push(g);
          }
        },
      };
      const lift = () => (now.legs === 'none' ? -0.035 : 0.17);
      const paint = () => {
        const [b, a, p] = COLORS[now.colors];
        for (const m of tone.body) m.color.set(b); for (const m of tone.accent) m.color.set(a);
        for (const m of tone.lid) m.color.set(b).multiplyScalar(0.94);
        for (const m of [...tone.body, ...tone.accent, ...tone.lid]) m.sheenColor.copy(m.color).lerp(tmp.set(0xffffff), 0.55);
        set.backdrop.material.color.set(p); paper.set(p);
      };
      // What has to be made again when a part changes: anything laid on the surface of what changed.
      const needs = { body: ['body', 'pattern', 'eyes', 'mouth', 'top', 'legs'], eyes: ['eyes', 'mouth', 'pattern'], mouth: ['mouth'], colors: ['mouth'], top: ['top'], legs: ['legs'], pattern: ['pattern'], seed: ['pattern', 'eyes'] };
      const apply = (r, all = false) => {
        const next = settle(r), dirty = new Set();
        for (const [k, parts] of Object.entries(needs)) if (all || next[k] !== now[k]) parts.forEach((p) => dirty.add(p));
        now = next;
        for (const k of needs.body) if (dirty.has(k)) { clear(slots[k]); make[k](); }
        body.position.y = lift(); paint();
        press.clear(); now.presses.slice(0, PRESSES).forEach((q, i) => press.set(i, q.p, q.n, q.r, q.d));
        return [...dirty];
      };
      apply(first, true);

      // ---- motion. Everything is a pure function of t plus `hand`, what a hand is doing to it right now (the toy
      // sets it; it stays at rest in a render, so the loop closes).
      const hand = { look: null, lean: [0, 0], squash: 1, squint: 0, blink: 0, part: null, partScale: 1, still: false, hop: 0.34 };
      const N = meta.seconds;
      const update = (time, frame) => {
        hand.tick?.(frame);
        const t = hand.still ? 0.25 : time;
        const breath = Math.sin((t / N) * Math.PI * 2 * 2) * 0.012;
        // one hop, from 1.5 s to 2.5 s; everything else is small
        const h = t > 1.5 && t < 2.5 ? kit.hop(t - 1.5, 1, hand.hop) : { y: 0, s: 1 };
        const land = t >= 2.5 && t < 3 ? 1 + 0.05 * Math.sin((t - 2.5) * 26) * Math.exp(-(t - 2.5) * 7) : 1;
        const tilt = 0.075 * bump(t, 2.75, 3.9) - 0.03 * bump(t, 0.2, 1.4);
        root.position.y = h.y;
        const s = (h.s * land + breath) * hand.squash;
        kit.squash(body, s);
        body.rotation.set(hand.lean[1], 0, tilt + hand.lean[0]);
        feet.children.forEach((f, i) => { f.rotation.x = h.y > 0.02 ? 0.45 * Math.min(1, h.y * 5) : 0; f.position.y = h.y > 0.02 ? -0.05 * Math.min(1, h.y * 5) : 0; });
        // the eyes move before the body does
        let look = hand.look ?? [0.55 * bump(t, 2.5, 3.9) - 0.5 * bump(t, 0.1, 1.3), 0.35 * (t > 1.35 && t < 2.2 ? 1 : 0)];
        const blink = Math.max(hand.blink, t >= 1.33 && t < 1.5 ? 1 : 0, t >= 3.9 && t < N ? 1 : 0, t >= 2.5 && t < 2.6 ? 0.6 : 0);
        for (const e of eyes) {
          e.ball.rotation.set(-look[1] * 0.5, look[0] * 0.55, 0);
          const shut = Math.min(1, Math.max(blink, hand.squint));
          if (e.bead) { e.ball.scale.y = 1 - 0.86 * shut; e.glint.visible = shut < 0.5; }
          else {
            const upper = 0.2 - look[1] * 0.18, open = 1.12;                 // radians the lid's rim sits above and below the middle
            e.lids[0].rotation.x = -THREE.MathUtils.lerp(open - upper, -0.12, shut); e.lids[1].rotation.x = THREE.MathUtils.lerp(1.02, 0.12, shut);
            e.glint.visible = shut < 0.55; e.crease.visible = shut > 0.9;
          }
        }
        const sway = (h.s - 1) * 1.1 + (land - 1) * 3 + breath * 1.5 + (hand.squash - 1) * 1.2;
        for (const g of tops) g.rotation.z = -g.userData.side * sway - tilt * 0.5;
        for (const g of arms) g.rotation.z = g.userData.side * (h.y * 3.2 - sway * 0.6 + (g.userData.side > 0 ? 1.7 * bump(t, 2.8, 3.8) + (t > 3 && t < 3.6 ? 0.25 * Math.sin(t * 25) : 0) : 0));
        for (const [k, g] of Object.entries(slots)) g.scale.setScalar(k === hand.part ? hand.partScale : 1);
        const w = (B.box[3] - B.box[0]) * (1.24 - h.y * 0.7) / Math.sqrt(s);
        shade.scale.set(w * 1.12, 1, w * 0.92); shade.material.uniforms.k.value = 0.72 / (1 + h.y * 5);
      };
      return { update, resize: fit, apply, press, hand, root, body, slots, get recipe() { return now; }, get eyes() { return eyes; }, front, normalAt, paper };
    },
  };
}

export const build = creature().build;
