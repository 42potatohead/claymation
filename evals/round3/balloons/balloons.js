// "A hot air balloon festival over rolling hills, shown wide: a dozen striped clay balloons drifting and bobbing in a slow loop above green hills dotted with tents and trees."
export const meta = {
  size: [1280, 720], seconds: 6, fps: 12, loop: true, light: 'morning',
  set: { backdrop: 0x7fc8f2, size: 10, back: 4, shadowSize: 6 },
  lens: { focus: 0.55, band: 0.28, blur: 2.4, vignette: 0.12 },
};

export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 2.6, 0], dir: [0, 0.2, 1], tallDir: [0, 0.25, 1], width: a >= 1 ? 11.5 : 7, height: 6.4, fov: 30, tallFov: 40 });
  fit(aspect);
  const sm = THREE.MathUtils.smoothstep;

  // ---- Hills: big lumpy mounds, paler and bluer the farther back they are.
  const hills = [
    // x, z, rx, ry, rz, colour
    [-7.5, -6.5, 6.5, 2.4, 3.0, 0xa9cfa8], [4.5, -7.5, 7.5, 3.0, 3.2, 0xa3cba4], [-0.5, -8.5, 5, 3.4, 2.6, 0xb4d4b0],
    [-5.0, -3.0, 5.2, 1.8, 2.4, 0x8ec28a], [5.5, -3.2, 5.0, 1.9, 2.4, 0x92c68c],
    [-0.2, -0.8, 4.4, 0.95, 1.6, 0x7fba70],
    [-4.6, 2.3, 3.6, 0.6, 1.3, 0x72ad62], [4.2, 2.6, 4.0, 0.7, 1.3, 0x78b366],
  ];
  const surf = (h, x, z) => { const [cx, cz, rx, ry, rz] = h; const q = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2; return q > 0 ? ry * Math.sqrt(q) : -1; };
  const hillsAt = (x, z) => Math.max(0, ...hills.map((h) => surf(h, x, z)));
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), kit.clay(0x86bd7c, { fast: true, scale: 1.6, wax: 0.3 })); flat.rotation.x = -Math.PI / 2; flat.position.set(0, 0.01, -2); flat.receiveShadow = true; scene.add(flat);
  hills.forEach((h, i) => {
    const [cx, cz, rx, ry, rz, col] = h;
    const g = new THREE.SphereGeometry(1, 48, 28); g.scale(rx, ry, rz);
    const m = new THREE.Mesh(g, kit.clay(col, { fast: true, scale: 1.6, wax: 0.3, detail: 0.7 }));
    m.position.set(cx, 0, cz); m.rotation.y = i * 0.4; m.castShadow = i > 4; m.receiveShadow = true; scene.add(m);
  });

  // ---- Little patchwork fields pressed on the nearest hill: flat pale and golden clay slabs.
  // ---- Trees: sculpted twice, cloned all over the near and middle hills.
  const treeA = new THREE.Group();
  treeA.add(piece(sd.capsule([0, 0, 0], [0.02, 0.28, 0], 0.045, 0.035), [-0.1, -0.05, -0.1, 0.1, 0.35, 0.1], 0x7a5238, { seed: 5, dents: 0, detail: 110, floor: null }));
  treeA.add(piece(op.blend(0.1, sd.sphere(0, 0.5, 0, 0.24), sd.sphere(-0.15, 0.38, 0.03, 0.17), sd.sphere(0.15, 0.4, -0.02, 0.18)), [-0.42, 0.15, -0.35, 0.42, 0.8, 0.35], 0x4f9a46, { seed: 6, dents: 2, detail: 70, floor: null }));
  const treeB = new THREE.Group();
  treeB.add(piece(sd.capsule([0, 0, 0], [0, 0.2, 0], 0.04, 0.035), [-0.1, -0.05, -0.1, 0.1, 0.25, 0.1], 0x7a5238, { seed: 7, dents: 0, detail: 110, floor: null }));
  treeB.add(piece(op.blend(0.08, sd.cone(0, 0.18, 0, 0.26, 0.04, 0.5, 0.06), sd.cone(0, 0.45, 0, 0.19, 0.03, 0.4, 0.05)), [-0.35, 0.1, -0.35, 0.35, 1.0, 0.35], 0x3f8a52, { seed: 8, dents: 2, detail: 70, floor: null }));
  const trees = [[-3.6, 1.7, 0.9, 0], [-2.6, 2.0, 1.2, 1], [3.2, 2.1, 1.1, 1], [4.6, 2.5, 0.9, 0], [-1.8, -0.2, 0.9, 0], [2.4, -0.6, 1.0, 1], [-6.0, -3.0, 1.4, 1], [-4.2, -3.6, 1.3, 0],
    [6.4, -3.0, 1.4, 0], [4.2, -3.9, 1.3, 1], [-7.0, 2.0, 1.1, 1], [7.5, 1.8, 1.0, 0]];
  trees.forEach(([x, z, s, k], i) => { const t = (k ? treeB : treeA).clone(); t.position.set(x, hillsAt(x, z) - 0.03, z); t.rotation.y = i * 1.7; t.scale.setScalar(s * (0.85 + 0.1 * (i % 3))); scene.add(t); });

  // ---- Festival tents: a round body and a cone roof, striped cream and a colour, cloned in a few colours.
  const tent = (c, seed) => {
    const g = new THREE.Group();
    g.add(piece(sd.cylinder(0, 0.13, 0, 0.26, 0.13, 0.04), [-0.34, -0.02, -0.34, 0.34, 0.3, 0.34], 0xf5e8cc, { seed, dents: 1, detail: 90, floor: null }));
    g.add(piece(sd.cone(0, 0.24, 0, 0.34, 0.025, 0.4, 0.05), [-0.42, 0.18, -0.42, 0.42, 0.68, 0.42], c, { seed: seed + 1, dents: 1, detail: 90, floor: null }));
    g.add(piece(sd.capsule([0, 0.6, 0], [0, 0.78, 0], 0.012), [-0.05, 0.55, -0.05, 0.05, 0.82, 0.05], 0x6b4e3d, { seed: seed + 2, lumps: 0, dents: 0, detail: 220, floor: null }));
    const flag = piece(sd.box(0.05, 0.76, 0, 0.05, 0.03, 0.006, 0.006), [-0.03, 0.7, -0.04, 0.14, 0.82, 0.04], 0xf6c445, { seed: seed + 3, lumps: 0, dents: 0, detail: 220, floor: null }); g.add(flag);
    return g;
  };
  const tentKinds = [tent(0xe5533d, 40), tent(0x3f8fc9, 44), tent(0xf0a93a, 48), tent(0x8a63b8, 52)];
  [[-1.2, 0.2], [-0.4, 0.55], [0.7, 0.35], [1.6, 0.0], [2.6, 0.4], [-2.3, 0.5], [0.2, -0.5], [-3.1, -0.2]].forEach(([x, z], i) => {
    const t = tentKinds[i % 4].clone(); t.position.set(x, hillsAt(x, z) - 0.04, z); t.rotation.y = i * 2.3; t.scale.setScalar(0.85 + 0.15 * (i % 3)); scene.add(t);
  });

  // ---- Grass tufts / flowers in the foreground, blurred by the lens.
  const tuft = piece(op.union(sd.cone(0, 0, 0, 0.07, 0.015, 0.35, 0.03), sd.cone(0.08, 0, 0.02, 0.06, 0.012, 0.28, 0.03), sd.cone(-0.07, 0, -0.01, 0.06, 0.012, 0.3, 0.03)), [-0.2, -0.05, -0.15, 0.2, 0.4, 0.15], 0x5fa04c, { seed: 60, dents: 0, detail: 90, floor: null });
  [[-3.4, 3.2], [-2.0, 3.4], [-0.6, 3.1], [1.2, 3.3], [2.8, 3.2], [4.1, 3.4], [-4.8, 3.0], [5.6, 3.1], [0.4, 3.6]].forEach(([x, z], i) => {
    const t = tuft.clone(); t.position.set(x, hillsAt(x, z) - 0.02, z); t.rotation.y = i * 2.1; t.scale.setScalar(2.2 + 0.5 * (i % 3)); scene.add(t);
  });

  // ---- Balloons: one teardrop envelope sculpted once in white, cloned with painted stripes.
  const envelope = op.blend(0.25, sd.sphere(0, 0, 0, 0.55), sd.drop(0, -0.78, 0, 0.12, 0.3, 0.6));
  const envMesh = piece(envelope, [-0.65, -0.95, -0.65, 0.65, 0.7, 0.65], 0xffffff, { seed: 30, lumps: 0.5, dents: 2, detail: 64, floor: null, material: { vertexColors: true } });
  const basketMesh = piece(op.carve(0.02, sd.box(0, -1.2, 0, 0.13, 0.1, 0.13, 0.035), sd.box(0, -1.08, 0, 0.1, 0.06, 0.1, 0.02)), [-0.18, -1.33, -0.18, 0.18, -1.06, 0.18], 0xb98552, { seed: 33, dents: 0, detail: 90, floor: null, material: { detail: 1.8, scale: 9 } });
  const ropeMesh = piece(op.union(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => sd.capsule([x * 0.12, -1.1, z * 0.12], [x * 0.09, -0.8, z * 0.09], 0.016))), [-0.17, -1.13, -0.17, 0.17, -0.77, 0.17], 0x6b4e3d, { seed: 35, lumps: 0, dents: 0, detail: 110, floor: null });
  const palettes = [[0xe5533d, 0xf6e7c8], [0x3f8fc9, 0xf6e7c8, 0xf0a93a], [0xf0a93a, 0xe5533d], [0x8a63b8, 0xf6e7c8], [0x4aa876, 0xf6e7c8], [0xe86f9a, 0xf6e7c8, 0xf0a93a], [0xf6c445, 0x3f8fc9], [0xe5533d, 0xf0a93a, 0xf6e7c8]];
  const mkBalloon = (pal, seed) => {
    const g = new THREE.Group();
    const cols = pal.map((c) => new THREE.Color(c)), n = cols.length, out = new THREE.Color();
    const geo = envMesh.geometry.clone();
    const N = 8;
    kit.paintGeometry(geo, (x, y, z) => {
      const s = (Math.atan2(z, x) / (Math.PI * 2) + 0.5) * N, idx = Math.floor(s), fr = s - idx;
      out.copy(cols[idx % n]).lerp(cols[(idx + n - 1) % n], 1 - sm(fr, 0, 0.07));
      return out;
    });
    const env = new THREE.Mesh(geo, envMesh.material); env.castShadow = env.receiveShadow = true; g.add(env);
    const b = basketMesh.clone(); const r = ropeMesh.clone(); g.add(b, r);
    return g;
  };
  // x, y, z, scale, palette
  const spec = [[-0.8, 3.9, 0.2, 1.3, 0], [2.3, 4.5, -0.8, 1.0, 1], [-3.6, 4.4, -1.6, 0.9, 2], [4.6, 3.7, -0.3, 1.1, 3], [-2.4, 2.9, 1.2, 0.85, 4], [1.0, 3.0, 1.4, 0.7, 5],
    [-5.6, 3.8, -2.6, 0.8, 6], [5.7, 5.0, -2.4, 0.75, 7], [-1.2, 5.5, -3.0, 0.6, 1], [3.1, 5.6, -3.2, 0.55, 4], [-7.0, 5.0, -4.2, 0.5, 3], [6.9, 2.9, -1.2, 0.7, 2]];
  const balloons = spec.map(([x, y, z, s, p], i) => {
    const g = mkBalloon(palettes[p], i); g.scale.setScalar(s); g.userData = { x, y, z, ph: i * 1.9, ax: 0.25 + 0.05 * (i % 3), ay: 0.1 + 0.03 * (i % 4) }; g.position.set(x, y, z); scene.add(g); return g;
  });

  // ---- Clouds hung in the air.
  const cloud = (seed, w, detail = 40) => piece(op.intersect(op.blend(0.12, sd.sphere(0, 0, 0, 0.26 * w), sd.sphere(-0.3 * w, -0.06, 0.02, 0.2 * w), sd.sphere(0.3 * w, -0.05, -0.02, 0.21 * w), sd.sphere(0.1 * w, 0.1 * w, 0.05, 0.2 * w)), sd.box(0, 0.25, 0, 2, 0.34 * w + 0.17, 2, 0)),
    [-0.6 * w, -0.2, -0.32 * w, 0.6 * w, 0.42 * w, 0.32 * w], 0xfbf7f2, { seed, lumps: 0.6, dents: 1, detail, floor: null, material: { shine: 0.2 } });
  const clouds = [[-6.0, 6.4, -5, 2.0, 0], [-0.5, 7.0, -6, 2.4, 1], [5.5, 6.6, -5, 1.9, 2], [3.0, 1.9, -4.5, 1.2, 3], [-4.0, 1.7, -4.8, 1.3, 4]].map(([x, y, z, w, ph], i) => {
    const c = cloud(70 + i, w, 28); c.castShadow = false; c.position.set(x, y, z); c.userData = { x, ph }; scene.add(c); return c;
  });

  return {
    resize: fit,
    update(t) {
      const a = (t / 6) * Math.PI * 2;
      for (const g of balloons) {
        const u = g.userData;
        g.position.set(u.x + u.ax * Math.sin(a + u.ph), u.y + u.ay * Math.sin(2 * a + u.ph), u.z + 0.15 * Math.cos(a + u.ph));
        g.rotation.set(0.03 * Math.sin(2 * a + u.ph + 1.2), 0.3 * Math.sin(a + u.ph), 0.05 * Math.sin(a + u.ph + 0.9));
      }
      for (const c of clouds) c.position.x = c.userData.x + 0.15 * Math.sin(a + c.userData.ph);
    },
  };
}
