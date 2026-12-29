// "Snail racing a turtle across a garden path, 5 s loop"
export const meta = {
  size: [1280, 720], fps: 12, seconds: 5, loop: true, light: 'morning',
  set: { backdrop: 0xcfe0bd, size: 9, back: 5, shadowSize: 3.6 },
  lens: { focus: 0.42, band: 0.2, blur: 3 },
};

export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece, eye, clay, noise3 } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 0.3, 0.0], dir: [0.15, 0.72, 1], tallDir: [0.2, 1.1, 1], width: 4.8, height: 2.6, fov: 30, tallWidth: 3.2, tallHeight: 4 });
  fit(aspect);
  const T = 5;
  const world = new THREE.Group(); world.rotation.y = 0; scene.add(world);

  // ---- ground: a sand path with a grass verge behind and in front
  const mkPlane = (w, d, z, fn, mat) => {
    const g = new THREE.PlaneGeometry(w, d, Math.round(w * 8), Math.round(d * 8)).rotateX(-Math.PI / 2).translate(0, 0, z);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const [r, gg, b] = fn(g.attributes.position.getX(i), g.attributes.position.getZ(i)); c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  };
  const gmat = clay(0xffffff, { scale: 2.4, detail: 1.2, prints: 0.3, shine: 0.1, vertexColors: true, fast: true });
  const sandC = [0.93, 0.8, 0.58], grassC = [0.52, 0.72, 0.36];
  const ground = mkPlane(24, 14, 0, (x, z) => {
    const s = Math.min(1, Math.max(0, (z + 1.55) / 0.25)) * Math.min(1, Math.max(0, (2.7 - z) / 0.3));  // path z -1.55..2.7
    const v = 0.93 + 0.1 * noise3(x * 2, 1, z * 2, 4);
    return [(grassC[0] + (sandC[0] - grassC[0]) * s) * v, (grassC[1] + (sandC[1] - grassC[1]) * s) * v, (grassC[2] + (sandC[2] - grassC[2]) * s) * v];
  }, gmat);
  ground.position.y = 0.004; scene.add(ground);

  // ---- scrolling layers (each shifts exactly one pattern period over the loop, so it closes)
  const scroller = (P, count) => { const g = new THREE.Group(); scene.add(g); g.userData = { P, count }; return g; };
  const near = scroller(2.4), far = scroller(1.8), mid = scroller(2.0);
  const rep = (grp, mesh, x, z, ry, s, y = 0) => { for (let k = -5; k <= 5; k++) { const m = mesh.clone(); m.position.set(x + k * grp.userData.P, y, z); m.rotation.y = ry; m.scale.multiplyScalar(s); grp.add(m); } };

  const stone = (rx, rz, c, seed) => piece(sd.ellipsoid(0, 0.03, 0, rx, 0.06, rz), [-rx - 0.05, -0.03, -rz - 0.05, rx + 0.05, 0.13, rz + 0.05], c, { seed, lumps: 0.8, dents: 1, detail: 70 });
  const stones = [0xc9b79a, 0xb8a58a, 0xd2c1a3].map((c, i) => stone(0.32 + 0.04 * i, 0.22, c, 80 + i));
  // path stones: two rows in the sand
  [[-0.7, 2.0, 0], [0.6, 2.2, 1], [-0.1, -1.0, 2], [1.0, -1.15, 0], [-1.0, -1.05, 1]].forEach(([x, z, i], k) => rep(near, stones[i], x, z, k * 1.3, 0.9 + 0.1 * (k % 3)));
  const pebble = (r, c, seed) => piece(sd.ellipsoid(0, 0.05, 0, r, 0.06, r * 0.8), [-r - 0.04, -0.03, -r, r + 0.04, 0.14, r], c, { seed, dents: 0, detail: 90 });
  const pebs = [pebble(0.09, 0xa59886, 90), pebble(0.07, 0xd0c4b0, 91)];
  [[-0.3, 0.2, 0], [0.5, 1.9, 1], [-1.0, 1.95, 1], [0.15, -0.8, 0], [0.9, 0.0, 1]].forEach(([x, z, i], k) => rep(near, pebs[i], x, z, k, 1));

  // grass tufts and flowers along the back verge (mid layer) and blurred far layer
  const tuft = piece(op.union(...[0, 1, 2, 3, 4].map((k) => sd.drop(k * 0.07 - 0.14, 0, Math.sin(k * 2.1) * 0.05, 0.055, 0.016, 0.18 + (k % 2) * 0.1))), [-0.22, -0.02, -0.12, 0.22, 0.4, 0.12], 0x7fb04e, { seed: 30, lumps: 0.4, dents: 0, detail: 90 });
  const daisy = (c, seed) => {
    const g = new THREE.Group();
    g.add(piece(sd.capsule([0, 0, 0], [0, 0.42, 0], 0.03, 0.025), [-0.06, -0.04, -0.06, 0.06, 0.46, 0.06], 0x6aa04a, { seed, dents: 0, lumps: 0.3, detail: 120, floor: 0 }));
    let pet = null;
    for (let i = 0; i < 6; i++) { const a = i * 1.047; const p = sd.ellipsoid(Math.cos(a) * 0.1, 0.44, Math.sin(a) * 0.1, 0.075, 0.025, 0.04); pet = pet ? op.union(pet, p) : p; }
    // petals rotated per angle approximated by round ellipsoids
    g.add(piece(op.union(pet, sd.ellipsoid(0, 0.44, 0, 0.06, 0.04, 0.06)), [-0.22, 0.38, -0.22, 0.22, 0.5, 0.22], c, { seed: seed + 1, dents: 0, lumps: 0.3, detail: 110, floor: null }));
    g.add(piece(sd.ellipsoid(0, 0.465, 0, 0.05, 0.03, 0.05), [-0.08, 0.42, -0.08, 0.08, 0.51, 0.08], 0xe8b13a, { seed: seed + 2, dents: 0, detail: 130, floor: null }));
    return g;
  };
  const dW = daisy(0xf6efe0, 100), dP = daisy(0xe98ea0, 104);
  [[-0.8, -2.0, 0], [0.4, -2.2, 1], [1.5, -1.9, 1]].forEach(([x, z, i], k) => rep(mid, tuft, x, z, k, 1.3));
  [[-0.2, -2.35, 0], [0.9, -2.5, 1]].forEach(([x, z, i], k) => rep(mid, i ? dP : dW, x, z, k * 2, 1.15));
  // far hedge: one low-detail lump each, pale and soft
  const hedgeMat = clay(0x9bbd80, { scale: 1.5, detail: 1, shine: 0.05, wax: 0.4, fast: true });
  const hedgeGeo = new THREE.SphereGeometry(1, 20, 14);
  [[-0.5, -4.2, 1.0, 0.8], [0.6, -4.5, 1.2, 1.0]].forEach(([x, z, s, h], k) => {
    for (let q = -5; q <= 5; q++) { const m = new THREE.Mesh(hedgeGeo, hedgeMat); m.scale.set(s, h, s * 0.8); m.position.set(x + q * far.userData.P, h * 0.6, z); m.castShadow = false; m.receiveShadow = true; far.add(m); }
  });
  // foreground tufts (blurred) low at the front corners
  const frontG = scroller(3.0);
  [[-1.5, 2.55, 0], [1.4, 2.7, 1]].forEach(([x, z, k]) => rep(frontG, tuft, x, z, k, 1.5));

  // ---- helpers
  const leg = (len, r, c, seed) => {
    const pv = new THREE.Group();
    pv.add(piece(sd.capsule([0, 0, 0], [0.02, -len, 0], r, r * 0.85), [-r - 0.05, -len - 0.1, -r - 0.05, r + 0.08, r + 0.05, r + 0.05], c, { seed, dents: 0, lumps: 0.5, detail: 80, floor: null }));
    return pv;
  };

  // ---- the turtle (faces +x), origin on the floor under the middle
  const turtle = new THREE.Group();
  const tLegs = [];
  const bellyF = sd.ellipsoid(0, 0.2, 0, 0.55, 0.15, 0.4);
  turtle.add(piece(bellyF, [-0.65, 0.0, -0.5, 0.65, 0.4, 0.5], 0xd9c487, { seed: 1, lumps: 0.6, dents: 1, detail: 64, floor: 0 }));
  const dome = sd.ellipsoid(0, 0.32, 0, 0.6, 0.38, 0.46);
  const grooves = [];
  const dy = (x, z) => 0.32 + 0.38 * Math.sqrt(Math.max(0.01, 1 - (x / 0.6) ** 2 - (z / 0.46) ** 2)) + 0.005;
  const line = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  for (const z of [-0.16, 0.16]) grooves.push(sd.coil(line((u) => { const x = -0.4 + 0.8 * u; return [x, dy(x, z), z]; }, 10), 0.017, 0.017));
  for (const x of [-0.2, 0.2]) grooves.push(sd.coil(line((u) => { const z = -0.34 + 0.68 * u; return [x, dy(x, z), z]; }, 10), 0.017, 0.017));
  const shellF = op.intersect(op.carve(0.02, dome, op.union(...grooves)), sd.box(0, 0.6, 0, 1, 0.6, 1, 0.01));
  const shell = piece(op.intersect(shellF, sd.box(0, 0.75, 0, 1, 0.65, 1, 0.01)), [-0.7, 0.18, -0.55, 0.7, 0.8, 0.55], 0x6c9a4a, { seed: 2, lumps: 0.8, dents: 2, detail: 72, floor: null, material: { hand: 0 } });
  turtle.add(shell);
  // rim of shell: coil
  const head = new THREE.Group(); head.position.set(0.52, 0.28, 0); turtle.add(head);
  const headF = op.blend(0.05, sd.capsule([-0.1, 0, 0], [0.12, 0.08, 0], 0.13, 0.12), sd.ellipsoid(0.2, 0.1, 0, 0.17, 0.14, 0.14));
  head.add(piece(headF, [-0.3, -0.2, -0.25, 0.45, 0.35, 0.25], 0xa9bf6a, { seed: 3, lumps: 0.5, dents: 1, detail: 90, floor: null }));
  for (const s of [-1, 1]) { const e = eye(0.065); e.position.set(0.27, 0.19, s * 0.1); e.rotation.y = Math.PI / 2 - s * 0.55; head.add(e); }
  head.add(piece(sd.capsule([0.34, 0.06, -0.06], [0.34, 0.06, 0.06], 0.012), [0.3, 0.0, -0.1, 0.38, 0.12, 0.1], 0x5a4a30, { seed: 5, dents: 0, detail: 200, floor: null }));
  for (const [x, z, ph] of [[0.35, 0.34, 0], [0.35, -0.34, 0.5], [-0.35, 0.34, 0.5], [-0.35, -0.34, 0]]) {
    const pv = leg(0.28, 0.1, 0xa9bf6a, 10 + tLegs.length); pv.position.set(x, 0.3, z * 0.9);
    pv.add(piece(sd.ellipsoid(0.07, -0.26, 0, 0.14, 0.06, 0.1), [-0.1, -0.36, -0.14, 0.26, -0.15, 0.14], 0x8fa955, { seed: 20 + tLegs.length, dents: 0, detail: 90, floor: null }));
    turtle.add(pv); tLegs.push({ pv, ph });
  }
  const tail = piece(sd.drop(0, 0, 0, 0.07, 0.015, 0.2), [-0.12, -0.08, -0.1, 0.12, 0.3, 0.1], 0xa9bf6a, { seed: 30, dents: 0, detail: 120, floor: null });
  tail.rotation.z = Math.PI / 2 + 0.2; tail.position.set(-0.55, 0.22, 0); turtle.add(tail);
  turtle.scale.setScalar(1.3);
  const tWrap = new THREE.Group(); tWrap.add(turtle); tWrap.rotation.y = -0.45; tWrap.position.z = -0.85; scene.add(tWrap);

  // ---- the snail (faces +x)
  const snail = new THREE.Group();
  const footShape = op.blend(0.07, sd.capsule([-0.48, 0.07, 0], [0.3, 0.09, 0], 0.09, 0.115), sd.ellipsoid(0.36, 0.17, 0, 0.14, 0.14, 0.12));
  const mouth = sd.capsule([0.5, 0.14, -0.04], [0.5, 0.14, 0.04], 0.014);
  const bodyF = op.intersect(op.carve(0.015, footShape, mouth), sd.box(0, 0.3, 0, 0.8, 0.3, 0.3, 0.01));
  const bodyPivot = new THREE.Group();
  bodyPivot.add(piece(bodyF, [-0.65, -0.02, -0.2, 0.62, 0.34, 0.2], 0xe8d3a0, { seed: 40, lumps: 0.6, dents: 1, detail: 110, floor: 0 }));
  snail.add(bodyPivot);
  const snShellF = op.scale(op.rotateX(sd.spiral(0, 0, 0, 0.04, 0.34, 0.075, 0), Math.PI / 2), 1, 1, 1.35);
  const sh = piece(snShellF, [-0.46, -0.46, -0.18, 0.46, 0.46, 0.18], 0xd0602f, { seed: 41, lumps: 0.6, dents: 2, detail: 90, floor: null });
  sh.position.set(-0.15, 0.42, 0); sh.rotation.z = 0.1; snail.add(sh);
  const stalkPiece = piece(sd.capsule([0, 0, 0], [0, 0.36, 0], 0.034, 0.026), [-0.06, -0.04, -0.06, 0.06, 0.4, 0.06], 0xe8d3a0, { seed: 42, dents: 0, lumps: 0.3, detail: 160, floor: null });
  const sHead = new THREE.Group(); sHead.position.set(0.4, 0.25, 0); snail.add(sHead);
  const stalks = [-1, 1].map((s) => {
    const pv = new THREE.Group(); pv.position.set(0.02, 0, s * 0.07); pv.rotation.set(-s * 0.3, 0, -0.1);
    pv.add(stalkPiece.clone());
    const e = eye(0.065); e.position.set(0, 0.35, 0); e.rotation.y = Math.PI / 2 - s * 0.2; pv.add(e);
    sHead.add(pv); return pv;
  });
  snail.scale.setScalar(1.15);
  const sWrap = new THREE.Group(); sWrap.add(snail); sWrap.rotation.y = -0.45; sWrap.position.z = 0.85; scene.add(sWrap);

  const TWO = Math.PI * 2;
  return {
    resize: fit,
    update(t) {
      const u = t / T;
      [near, mid, far, frontG].forEach((g, i) => { g.position.x = -g.userData.P * u * 1; });
      // turtle: plods steadily in place; 5 steps per loop, leaning into each step
      const tp = u * 5;
      tLegs.forEach(({ pv, ph }) => { const w = Math.sin((tp + ph) * TWO); pv.rotation.z = 0.5 * w; });
      const bob = 0.02 * Math.abs(Math.sin(tp * Math.PI * 2 / 2 * 1));
      turtle.position.y = bob;
      head.rotation.z = 0.08 * Math.sin(tp * TWO); head.position.y = 0.28 + 0.02 * Math.sin(tp * TWO);
      // relative positions: snail surges ahead then falls back, returning to start at u = 1
      tWrap.position.x = 0.35 + 0.3 * Math.sin(u * TWO + 2.2);
      sWrap.position.x = -0.35 + 0.45 * Math.sin(u * TWO);
      // snail: inchworm stretch, 5 per loop, eyes stalks lean back with speed
      const sp = u * 5, st = 0.5 + 0.5 * Math.sin(sp * TWO);
      bodyPivot.scale.set(1 + 0.12 * st, 1 - 0.07 * st, 1 - 0.04 * st);
      sHead.position.x = 0.4 + 0.07 * st;
      sh.position.y = 0.42 + 0.015 * (1 - st);
      stalks.forEach((pv, i) => { pv.rotation.z = -0.1 - 0.25 * st; });
    },
  };
}
