// "A clay penguin in a red scarf belly-slides down an endless snowy hill, steering round pine trees and rocks and scooping up fish."
// Rules in logic.js; this file only draws them. Tilted world group: the hill runs down the screen's far side.
import { Game, ROW, LANE, LANES, FIRST, autopilot } from './logic.js';

export const meta = {
  size: [1280, 720], seconds: 12, fps: 12, loop: false, still: 4, light: 'snow',
  set: { backdrop: 0xcfe0ee, size: 8, sweep: false, shadowSize: 9 },
  lens: { focus: 0.42, band: 0.24, blur: 2.2, vignette: 0.25 },
};
const SKY = 0xcfdfee, TILT = 0.42, HALF = 9;

export function build({ THREE, kit, scene, camera, set, aspect, meta: m, headless }) {
  const { sd, op, piece, eye, clay } = kit;
  set.backdrop.visible = false;
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 14, 30);
  const world = new THREE.Group(); world.rotation.x = -TILT; scene.add(world);   // local -z runs downhill

  // ground height: gentle swell near the track, banks rising at the sides
  const hAt = (x, z) => 0.035 * Math.sin(x * 1.1 + z * 0.35) + 0.03 * Math.sin(z * 0.9 - x * 0.4) + Math.pow(Math.max(0, Math.abs(x) - 3.4), 1.5) * 0.28;
  const snowMat = clay(0xf1f4f6, { scale: 2.6, detail: 0.9, prints: 0.25, shine: 0.25, wax: 0.6, vertexColors: true, fast: true });
  const makeGround = (i) => {
    const g = new THREE.PlaneGeometry(HALF * 2, ROW + 0.01, 36, 3).rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), z = p.getZ(v) - i * ROW;       // world-of-hill z
      p.setY(v, hAt(x, z));
      const tint = 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.5) * Math.sin(z * 0.31), far = Math.min(1, Math.abs(x) / 8);
      col[v * 3] = 0.93 - 0.04 * tint - 0.05 * far; col[v * 3 + 1] = 0.96 - 0.03 * tint - 0.03 * far; col[v * 3 + 2] = 1.0 - 0.01 * tint;
    }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(g, snowMat); mesh.receiveShadow = true; return mesh;
  };
  // ski groove either side of the line the penguin cut: a darker, pressed strip on each lane edge is too fussy; use
  // soft snow lumps and drifts instead.
  const lump = [0, 1].map((n) => piece(sd.ellipsoid(0, 0.2, 0, 0.5 + n * 0.15, 0.36 + n * 0.1, 0.45 + n * 0.1), [-0.9, -0.05, -0.7, 0.9, 0.7, 0.7], 0xe9eff4, { seed: 20 + n, lumps: 0.6, dents: 1, detail: 26, floor: 0, material: { wax: 0.6, shine: 0.25 } }));

  // pine tree: trunk plus three stacked soft cones
  const pine = (seed, c) => {
    const g = new THREE.Group();
    g.add(piece(sd.cylinder(0, 0.18, 0, 0.1, 0.2, 0.05), [-0.2, -0.05, -0.2, 0.2, 0.5, 0.2], 0x7a5438, { seed, detail: 50, dents: 1 }));
    const tiers = [[0.3, 0.52, 0.55], [0.72, 0.4, 0.5], [1.1, 0.28, 0.45]];
    g.add(piece(op.blend(0.08, ...tiers.map(([y, r, h]) => sd.cone(0, y, 0, r, 0.03, h, 0.08))), [-0.65, 0.2, -0.65, 0.65, 1.7, 0.65], c, { seed: seed + 1, lumps: 0.9, dents: 3, detail: 34, floor: null }));
    g.add(piece(op.union(...tiers.map(([y, r, h]) => sd.ellipsoid(0, y + h * 0.82, 0, r * 0.52, 0.05, r * 0.52))), [-0.4, 0.2, -0.4, 0.4, 1.6, 0.4], 0xf7fafb, { seed: seed + 2, lumps: 0.5, dents: 0, detail: 36, floor: null }));
    return g;
  };
  const pines = [pine(100, 0x4f8a63), pine(110, 0x5c9a6a), pine(120, 0x47806a)];
  const rocks = [0, 1].map((n) => {
    const g = new THREE.Group();
    g.add(piece(op.blend(0.1, sd.ellipsoid(0, 0.28, 0, 0.5, 0.34, 0.42), sd.ellipsoid(0.22 * (n ? -1 : 1), 0.22, 0.12, 0.3, 0.26, 0.3)), [-0.85, -0.05, -0.8, 0.85, 0.75, 0.8], n ? 0x8b8fa0 : 0x9a9390, { seed: 130 + n, lumps: 1.1, dents: 4, flats: 12, detail: 42, floor: 0 }));
    g.add(piece(op.skin(sd.ellipsoid(0, 0.28, 0, 0.5, 0.34, 0.42), sd.ellipsoid(0, 0.56, 0, 0.4, 0.14, 0.34), 0.05, 0.05), [-0.7, 0.2, -0.6, 0.7, 0.75, 0.6], 0xf4f7f9, { seed: 140 + n, lumps: 0.5, dents: 0, detail: 40, floor: null }));
    return g;
  });
  // fish: a plump body and a tail, plus a bead eye
  const fish = new THREE.Group();
  const fb = op.blend(0.05, sd.ellipsoid(0, 0, 0, 0.2, 0.11, 0.11), sd.drop(-0.17, 0, 0, 0.03, 0.09, 0.0001 + 0.0) , sd.ellipsoid(-0.26, 0, 0, 0.1, 0.12, 0.025));
  fish.add(piece(op.blend(0.05, sd.ellipsoid(0, 0, 0, 0.23, 0.12, 0.1), sd.ellipsoid(-0.28, 0, 0, 0.1, 0.04, 0.14), sd.ellipsoid(0.02, 0.12, 0, 0.07, 0.04, 0.018)), [-0.5, -0.22, -0.25, 0.32, 0.26, 0.25], 0xf0905a, { seed: 150, lumps: 0.4, dents: 0, detail: 100, floor: null }));
  fish.add(piece(sd.ellipsoid(0.02, -0.05, 0, 0.15, 0.04, 0.115), [-0.2, -0.15, -0.2, 0.25, 0.05, 0.2], 0xf8e2c8, { seed: 151, lumps: 0.3, dents: 0, detail: 110, floor: null }));
  const fe = kit.bead(0x20242c, { gloss: 1 }); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), fe); b.position.set(0.14, 0.03, s * 0.1); fish.add(b); }
  const puffGeo = piece(sd.sphere(0, 0, 0, 0.18), [-0.24, -0.24, -0.24, 0.24, 0.24, 0.24], 0xf6f9fb, { seed: 160, lumps: 0.8, dents: 0, detail: 50, floor: null, material: { wax: 0.7, shine: 0.2 } });

  // far hills: plain domes, paler with distance (no sculpting needed)
  const farMat = (c) => clay(c, { fast: true, scale: 1.2, detail: 0.4, prints: 0 });
  const mounts = [[-9, 0xe0e9f1, 3.2, 2.6, -2], [10, 0xe3ebf2, 3.6, 3, -8], [-14, 0xd6e2ee, 4.6, 3.6, -20], [16, 0xd3dfeb, 5, 4, -26]];

  // ---- penguin: lies on its belly, head up and forward. Modelled facing +z, then turned to face downhill.
  const peng = new THREE.Group(), pen = new THREE.Group(); peng.add(pen); peng.scale.setScalar(0.9); pen.rotation.y = Math.PI;
  const torso = sd.ellipsoid(0, 0.3, -0.05, 0.37, 0.29, 0.52);
  const head = sd.ellipsoid(0, 0.56, 0.5, 0.29, 0.27, 0.29);
  const flip = (s) => sd.capsule([s * 0.3, 0.3, 0.12], [s * 0.74, 0.2, -0.05], 0.1, 0.05);
  const bodyF = op.blend(0.1, torso, head, flip(-1), flip(1));
  const bodyP = piece(bodyF, [-0.9, 0, -0.75, 0.9, 0.9, 0.85], 0x35476a, { seed: 200, lumps: 0.8, dents: 2, flats: 8, detail: 56, floor: 0 });
  const belly = piece(op.skin(torso, sd.ellipsoid(0, 0.18, 0.2, 0.3, 0.18, 0.42), 0.035, 0.04), [-0.5, 0, -0.5, 0.5, 0.6, 0.8], 0xf4efe4, { seed: 201, lumps: 0.4, dents: 0, detail: 56, floor: null });
  const face = piece(op.skin(head, sd.ellipsoid(0, 0.5, 0.68, 0.23, 0.21, 0.18), 0.035, 0.04), [-0.35, 0.3, 0.4, 0.35, 0.85, 0.95], 0xf4efe4, { seed: 202, lumps: 0.3, dents: 0, detail: 70, floor: null });
  const feet = piece(op.union(sd.ellipsoid(-0.17, 0.09, -0.62, 0.13, 0.06, 0.19), sd.ellipsoid(0.17, 0.09, -0.62, 0.13, 0.06, 0.19)), [-0.4, 0, -0.9, 0.4, 0.25, -0.3], 0xf0a43c, { seed: 203, dents: 0, detail: 80, floor: 0 });
  const beak = piece(sd.drop(0, 0, 0, 0.085, 0.02, 0.2), [-0.14, -0.1, -0.14, 0.14, 0.3, 0.14], 0xf0a43c, { seed: 204, dents: 0, lumps: 0.3, detail: 110, floor: null });
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.54, 0.73);
  const headG = new THREE.Group(); headG.position.set(0, 0, 0);
  pen.add(bodyP, belly, feet);
  // the head parts turn together about the neck
  const neck = new THREE.Group(); neck.position.set(0, 0.5, 0.42); pen.add(neck);
  const hp = [face, beak]; for (const o of hp) { o.position.sub(neck.position); neck.add(o); }
  for (const s of [-1, 1]) { const e = eye(0.09); e.position.set(s * 0.21, 0.64, 0.62).sub(neck.position); e.rotation.y = s * 0.85; neck.add(e); }
  // scarf: a ring round the neck and two trailing ends that flap
  const ring = []; for (let k = 0; k <= 22; k++) { const a = k / 22 * Math.PI * 2; ring.push([Math.cos(a) * 0.27, 0.42 + Math.sin(a) * 0.27, 0.32]); }
  pen.add(piece(sd.coil(ring, 0.075, 0.075), [-0.4, 0.1, 0.2, 0.4, 0.75, 0.45], 0xd8493e, { seed: 205, lumps: 0.5, dents: 1, detail: 70, floor: null }));
  const tails = [0, 1].map((n) => {
    const pts = []; for (let k = 0; k <= 8; k++) pts.push([Math.sin(k * 0.7 + n) * 0.04, -k * 0.01, -k * 0.085]);
    const t = piece(sd.coil(pts, 0.07, 0.045), [-0.2, -0.95, -1.15, 0.2, 0.15, 0.12], 0xd8493e, { seed: 206 + n, lumps: 0.5, dents: 1, detail: 70, floor: null });
    t.position.set(n ? 0.15 : -0.1, 0.58, 0.27); t.rotation.x = 0.1; pen.add(t); return t;
  });
  pen.add(neck);
  const pengRoot = new THREE.Group(); pengRoot.add(peng); world.add(pengRoot);
  const puffs = [0, 1, 2, 3, 4].map(() => { const p = puffGeo.clone(); p.visible = false; world.add(p); return p; });

  // ---- hill rows
  let game = new Game(m.seed ?? 1), t0 = 0;
  const rows = new Map();
  const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const makeRow = (i) => {
    const row = game.row(i), g = new THREE.Group(); g.position.z = -i * ROW; g.userData.fish = null;
    g.add(Object.assign(makeGround(i), {}));
    const put = (o, x, zf, sc = 1, ry = 0) => { o.position.set(x, hAt(x, -i * ROW + zf * ROW) - 0.02, zf * ROW); o.scale.setScalar(sc); o.rotation.y = ry; g.add(o); return o; };
    for (const o of row.obs) {
      const x = o.lane * LANE, v = Math.floor(hash(i, o.lane + 9) * 3);
      if (o.kind === 'tree') put(pines[v].clone(), x, 0, 0.95 + hash(i, o.lane) * 0.12, hash(i, o.lane + 3) * 6);
      else put(rocks[v % 2].clone(), x, 0, 0.85 + hash(i, o.lane) * 0.15, hash(i, o.lane + 5) * 6);
    }
    if (row.fish != null) { const f = fish.clone(); f.position.set(row.fish * LANE, hAt(row.fish * LANE, -i * ROW) + 0.55, 0); f.userData.base = f.position.y; f.scale.setScalar(1.7); g.add(f); g.userData.fish = f; }
    // side dressing: trees and lumps, bigger and paler further out
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) if (hash(i, s * 3 + k) < 0.8) {
        const x = s * (3.7 + hash(i, s + 21 + k) * 4.2), far = (Math.abs(x) - 3.7) / 4.2;
        const t = put(pines[Math.floor(hash(i, s + k * 5) * 3)].clone(), x, (hash(i, s + 33 + k) - 0.5) * 0.9, 1.5 + far * 1.2 + hash(i, k + 4) * 0.4, hash(i, s * 7 + k) * 6);
        t.position.y += 0.0;
      }
      if (hash(i, s + 51) < 0.7) put(lump[Math.floor(hash(i, s + 53) * 2)].clone(), s * (3.6 + hash(i, s + 55) * 2.2), (hash(i, s + 57) - 0.5), 0.8 + hash(i, s + 59) * 0.5, hash(i, s + 61) * 6);
    }
    world.add(g); rows.set(i, g);
  };
  const keepRows = (centre) => {
    for (let i = centre - 4; i <= centre + 15; i++) if (i >= 0 && !rows.has(i)) makeRow(i);
    for (const [i, g] of rows) if (i < centre - 4 || i > centre + 15) { world.remove(g); rows.delete(i); }
  };
  // ---- camera: behind and above the penguin, looking down the hill, a little ahead
  let followD = 0; const V = new THREE.Vector3(), Q = new THREE.Quaternion(); let dist = 10;
  const view = (a) => {
    const tgt = world.localToWorld(V.set(0, 0.4, -followD - 2.6).clone());
    const q = world.quaternion;
    const mk = (d) => new THREE.Vector3(...d).applyQuaternion(q).toArray();
    dist = kit.frame(camera, a, { target: tgt.toArray(), dir: mk([0, 0.42, 1.3]), tallDir: mk([0, 0.85, 1.1]), width: 8.6, height: 5.2, tallWidth: 5.2, tallHeight: 9, fov: 34, tallFov: 42 });
    scene.fog.near = dist + 2; scene.fog.far = dist + 17;
    set.root.position.copy(world.localToWorld(V.set(0, 0, -followD - 3).clone()));
  };
  let aspectNow = aspect; view(aspect);

  const demo = !!(m.demo || headless);
  let lastT = 0;
  const api = {
    get game() { return game; }, get demo() { return demo; },
    restart(seed = Math.floor(Math.random() * 1e6)) { for (const g of rows.values()) world.remove(g); rows.clear(); game = new Game(seed); t0 = lastT; followD = 0; },
    press(cmd) { return game.input(cmd, lastT - t0); },
    resize(a) { aspectNow = a; view(a); },
    update(t) {
      lastT = t; const gt = t - t0;
      if (demo) { const c = autopilot(game, gt); if (c) game.input(c, gt); }
      game.step(gt);
      if (demo && game.state === 'over' && gt - game.overAt > 1.8) { api.restart(game.seed + 1); return api.update(t); }
      const p = game.pose(gt);
      keepRows(Math.round(p.dist / ROW));
      const fr = Math.floor(gt * 12 + 1e-6);      // stop-motion frame index
      for (const [i, g] of rows) { const f = g.userData.fish; if (f) { f.visible = !game.taken.has(i); f.rotation.set(0.5, fr * 0.35 + i, 0.15); f.position.y = f.userData.base + 0.05 * Math.sin(fr * 0.9 + i); } }
      // penguin
      const z = -p.dist, x = p.x, gy = hAt(x, z);
      let bump = p.speed > 0 ? 0.02 * Math.sin(fr * 2.1) : 0;
      pengRoot.position.set(x, gy + bump, z);
      pen.position.set(0, 0, 0);
      peng.rotation.set(0, -p.lean * 0.5, -p.lean * 0.45);
      if (p.over) {
        const k = Math.min(p.since / 0.9, 1), e = kit.ease.back ? kit.ease.back(k) : k;
        peng.rotation.set(-6.28 * e, -p.lean * 0.5 + 0.9 * e, 0.5 * e);
        pengRoot.position.z = z - 0.8 * Math.sin(k * Math.PI * 0.5);
        pengRoot.position.y = gy + 0.35 * Math.sin(k * Math.PI);
      }
      // pitch the nose down the slope slightly and breathe; head glances back over the shoulder in a held beat
      const beat = Math.floor(gt * 12 / 30) % 2, glance = (Math.floor(gt * 12) % 30) < 10 && p.speed > 0 ? 1 : 0;
      neck.rotation.set(-0.25 + (p.over ? 0.4 : 0), glance ? 1.5 * (beat ? -1 : 1) : -p.lean * 0.5, 0);
      tails.forEach((t2, n) => { t2.rotation.set(0.12 + 0.12 * Math.sin(fr * 1.3 + n * 2), 0.2 * Math.sin(fr * 0.9 + n) * (n ? -1 : 1), 0); });
      // snow spray behind: replacement puffs
      puffs.forEach((q, k) => {
        const show = p.speed > 0 && !p.over; q.visible = show;
        if (show) { const jx = (hash(fr, k) - 0.5) * 0.5, s = 0.5 + k * 0.28 - 0.1 * hash(fr, k + 7); q.scale.setScalar(s); q.position.set(x + jx - p.lean * 0.3 * k * 0.3, gy + 0.12 + 0.07 * k, z + 0.7 + k * 0.28 + hash(fr, k + 3) * 0.2); }
      });
      followD += (p.dist - followD) * 0.5;      // a hand-cranked dolly: close the gap by half each frame
      view(aspectNow);
    },
  };
  api.update(0);
  return api;
}
