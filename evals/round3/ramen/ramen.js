// "Ramen with steam, chopsticks lifting noodles, 3 s loop"
export const meta = {
  size: [1280, 720], fps: 12, seconds: 3, loop: true, light: 'studio',
  set: { backdrop: 0xeed3b4, size: 7 },
  lens: { focus: 0.55, band: 0.26, blur: 2.2 },
};
export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0.2, 1.35, 0.1], dir: [0, 0.65, 1], width: 3.9, height: 3.7 });
  fit(aspect);
  const BR = 0.66; // broth surface

  // Bowl
  const outer = sd.ellipsoid(0, 0.85, 0, 1.2, 0.85, 1.2);
  const inner = sd.ellipsoid(0, 0.95, 0, 1.06, 0.8, 1.06);
  const bowlShape = op.intersect(op.carve(0.04, outer, inner), sd.box(0, 0.45, 0, 1.4, 0.45, 1.4, 0.03));
  const bowl = piece(bowlShape, [-1.3, 0, -1.3, 1.3, 1.0, 1.3], 0xc4513e, { seed: 2, lumps: 0.7, detail: 50, floor: 0 });
  scene.add(bowl);
  const band = piece(op.intersect(op.carve(0.03, sd.ellipsoid(0, 0.85, 0, 1.215, 0.85, 1.215), sd.ellipsoid(0, 0.95, 0, 1.06, 0.8, 1.06)), sd.box(0, 0.5, 0, 1.4, 0.07, 1.4, 0.02)), [-1.3, 0.3, -1.3, 1.3, 0.7, 1.3], 0xf2e4c8, { seed: 3, detail: 30, floor: null, lumps: 0.5 });
  scene.add(band);
  // Broth
  const broth = piece(sd.cylinder(0, BR - 0.04, 0, 1.0, 0.05, 0.03), [-1.1, BR - 0.15, -1.1, 1.1, BR + 0.05, 1.1], 0xc98a3a, { seed: 4, detail: 28, floor: null, lumps: 0.3, material: { shine: 0.7, scale: 2.5 } });
  scene.add(broth);
  // Noodle nest on the broth
  const nestPts = (r0, r1, turns, y, ph) => { const p = []; for (let i = 0; i <= 40; i++) { const a = ph + i / 40 * turns * 6.28, r = r0 + (r1 - r0) * i / 40; p.push([Math.cos(a) * r, y + 0.05 * Math.sin(i * 1.3), Math.sin(a) * r * 0.9]); } return p; };
  const nest = piece(op.blend(0.03, sd.coil(nestPts(0.7, 0.25, 2.2, BR + 0.02, 0), 0.05, 0.05), sd.coil(nestPts(0.5, 0.12, 1.6, BR + 0.06, 2), 0.05, 0.05)),
    [-0.85, BR - 0.1, -0.85, 0.85, BR + 0.22, 0.85], 0xf0cf72, { seed: 5, detail: 80, floor: null, lumps: 0.5 });
  scene.add(nest);

  // Toppings
  const egg = new THREE.Group();
  const eggW = piece(sd.ellipsoid(0, 0, 0, 0.3, 0.13, 0.22), [-0.4, -0.2, -0.3, 0.4, 0.2, 0.3], 0xf8f0e0, { seed: 6, detail: 60, floor: null, material: { shine: 0.6 } });
  const yolk = piece(sd.ellipsoid(0, 0.07, 0, 0.14, 0.09, 0.12), [-0.2, -0.05, -0.2, 0.2, 0.2, 0.2], 0xf0a830, { seed: 7, detail: 60, floor: null, material: { shine: 0.8 } });
  egg.add(eggW, yolk); egg.position.set(-0.55, BR + 0.04, 0.5); egg.rotation.y = 0.4; scene.add(egg);
  const egg2 = egg.clone(); egg2.position.set(-0.15, BR + 0.04, 0.72); egg2.rotation.y = -0.3; scene.add(egg2);
  const nar = new THREE.Group();
  const narB = piece(sd.cylinder(0, 0, 0, 0.24, 0.035, 0.015), [-0.3, -0.08, -0.3, 0.3, 0.08, 0.3], 0xf6ece0, { seed: 8, detail: 60, floor: null });
  const narS = piece(op.skin(sd.cylinder(0, 0, 0, 0.24, 0.035, 0.015), sd.spiral(0, 0.035, 0, 0.03, 0.19, 0.03, 0.01), 0.02, 0.02), [-0.3, -0.08, -0.3, 0.3, 0.1, 0.3], 0xe8798f, { seed: 9, detail: 60, floor: null });
  nar.add(narB, narS); nar.position.set(0.6, BR + 0.04, 0.55); nar.rotation.set(0.15, 0.3, 0.1); scene.add(nar);
  const chashu = piece(sd.cylinder(0, 0, 0, 0.3, 0.04, 0.03), [-0.4, -0.1, -0.4, 0.4, 0.1, 0.4], 0xc98a6a, { seed: 10, detail: 55, floor: null });
  chashu.position.set(0.75, BR + 0.05, -0.2); chashu.rotation.set(-0.2, 0.5, 0.15); scene.add(chashu);
  const nori = piece(sd.box(0, 0, 0, 0.32, 0.45, 0.025, 0.012), [-0.4, -0.55, -0.1, 0.4, 0.55, 0.1], 0x2f4a38, { seed: 11, detail: 60, floor: null, lumps: 0.4, material: { wax: 0.3 } });
  nori.position.set(-0.55, BR + 0.4, -0.55); nori.rotation.set(-0.25, 0.55, 0); scene.add(nori);
  const sc = piece(op.union(...[0, 1, 2, 3, 4, 5].map((i) => sd.torus(Math.cos(i * 1.9) * 0.4, 0, Math.sin(i * 1.9) * 0.4, 0.045, 0.02))), [-0.5, -0.06, -0.5, 0.5, 0.06, 0.5], 0x7cb04e, { seed: 12, detail: 130, floor: null });
  sc.position.set(0.1, BR + 0.1, -0.3); scene.add(sc);

  // Soy dish in front, tea cup behind
  const dish = piece(op.carve(0.02, sd.cylinder(0, 0.07, 0, 0.38, 0.07, 0.03), sd.cylinder(0, 0.16, 0, 0.29, 0.07, 0.02)), [-0.45, 0, -0.45, 0.45, 0.2, 0.45], 0xf2e4c8, { seed: 40, detail: 70, floor: 0 });
  dish.position.set(1.85, 0, 0.35); scene.add(dish);
  const soy = piece(sd.cylinder(0, 0.1, 0, 0.29, 0.02, 0.01), [-0.35, 0.05, -0.35, 0.35, 0.2, 0.35], 0x3a2418, { seed: 41, detail: 50, floor: null, material: { shine: 0.8 } });
  soy.position.copy(dish.position); scene.add(soy);
  const cup = piece(op.carve(0.03, sd.cylinder(0, 0.3, 0, 0.3, 0.3, 0.06), sd.cylinder(0, 0.42, 0, 0.23, 0.3, 0.04)), [-0.4, 0, -0.4, 0.4, 0.65, 0.4], 0x7ea3a8, { seed: 42, detail: 55, floor: 0 });
  cup.position.set(-1.7, 0, -1.2); scene.add(cup);
  // Table
  const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), kit.clay(0xb98f66, { fast: true }));
  table.rotation.x = -Math.PI / 2; table.position.y = -0.005; table.receiveShadow = true; scene.add(table);

  // Chopsticks + hanging noodles; local origin = pinch point
  const lift = new THREE.Group();
  const stickShape = (s) => sd.capsule([s * 0.025, 0, 0.0], [s * 0.1 + 0.55, 0.95, -0.25 + s * 0.12], 0.032, 0.05);
  for (const s of [-1, 1]) {
    const st = piece(stickShape(s), [-0.2, -0.15, -0.6, 1.2, 1.7, 0.3], 0xa8683a, { seed: 13 + s, detail: 60, floor: null, lumps: 0.4 });
    lift.add(st);
  }
  const strands = [];
  for (let i = 0; i < 6; i++) {
    const off = (i - 2.5) * 0.045, ph = i * 1.1, pts = [];
    for (let j = 0; j <= 14; j++) {
      const u = j / 14, y = -u * 1.6;
      pts.push([off * (0.25 + 0.75 * u) + 0.1 * Math.sin(u * 5 + ph) * u + 0.1 * u * u * Math.cos(ph), y, 0.05 * Math.cos(u * 4 + ph * 1.7) * u + (i % 2 ? 0.03 : -0.03) * u]);
    }
    strands.push(sd.coil(pts, 0.04, 0.04));
  }
  const noodles = piece(op.union(...strands), [-0.4, -1.7, -0.3, 0.4, 0.1, 0.3], 0xf0cf72, { seed: 20, detail: 90, floor: null, lumps: 0.5 });
  lift.add(noodles);
  scene.add(lift);

  // Steam
  const puffs = [];
  for (let i = 0; i < 12; i++) {
    const m = piece(sd.ellipsoid(0, 0, 0, 0.14, 0.12, 0.13), [-0.2, -0.2, -0.2, 0.2, 0.2, 0.2], 0xffffff, { seed: 30 + i, detail: 40, floor: null, ao: 0, material: { wax: 0.5, shine: 0.1 } });
    m.material = m.material.clone(); m.material.transparent = true; m.castShadow = false; m.receiveShadow = false; m.material.emissive = new THREE.Color(0xffffff); m.material.emissiveIntensity = 0.55; m.material.depthWrite = false;
    puffs.push(m); scene.add(m);
  }
  return {
    resize: fit,
    update(t) {
      const T = meta.seconds, ph = t / T;
      const lf = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
      lift.position.set(0.05, 1.72 + 0.28 * lf, 0.3);
      lift.rotation.z = -0.03 * Math.sin(ph * Math.PI * 2);
      puffs.forEach((m, i) => {
        const col = i % 3, k = Math.floor(i / 3);
        const p = (ph * 2 + i / 12) % 1; // period 1.5s divides 3s
        const cx = [-0.35, 0.1, 0.5][col] + 0.0, cz = [0.0, -0.2, 0.1][col];
        const s = Math.sin(p * Math.PI);
        m.position.set(cx + 0.12 * Math.sin(p * 6 + i * 2), 1.3 + p * 1.3, cz);
        m.scale.setScalar(0.3 + 1.0 * s * (0.6 + 0.4 * p));
        m.material.opacity = 0.7 * s;
        m.visible = s > 0.05;
      });
    },
  };
}
