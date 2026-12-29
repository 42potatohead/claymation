// "Cat asleep on a windowsill, rain on the glass, 6 s loop"
export const meta = {
  size: [1280, 720], fps: 12, seconds: 6, loop: true, light: 'rainy',
  set: { backdrop: 0x8f9aa0, size: 7, back: 2.5 },
  lens: { focus: 0.42, band: 0.22, blur: 2.5 },
};

export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 0.75, 0], dir: [0.12, 0.38, 1], width: 5.0, height: 2.8, fov: 30,
    tallDir: [0.1, 0.5, 1], tallTarget: [0, 0.8, 0], tallWidth: 3.4, tallHeight: 4.2 });
  fit(aspect);
  const world = new THREE.Group(); world.position.y = 0.1; scene.add(world);

  // Windowsill: a thick slab.
  const sillF = sd.box(0, -0.16, 0.25, 2.7, 0.16, 0.7, 0.07);
  const sill = piece(sillF, [-2.9, -0.4, -0.55, 2.9, 0.02, 1.1], 0xd9c6a8, { seed: 2, lumps: 0.8, floor: null, detail: 28 });
  world.add(sill);

  // Window frame: four rolled bars plus a mullion, standing behind the cat.
  const fz = -0.55, W = 2.55, H = 2.45;
  const bar = (cx, cy, hx, hy) => sd.box(cx, cy, fz, hx, hy, 0.09, 0.05);
  const frameF = op.blend(0.04, bar(0, 0.06 + H, W, 0.1), bar(-W, 0.06 + H / 2, 0.1, H / 2 + 0.1), bar(W, 0.06 + H / 2, 0.1, H / 2 + 0.1),
    bar(0, 0.0, W, 0.08), bar(0, 0.06 + H * 0.5, 0.07, H / 2), bar(0, 0.06 + H * 0.62, W, 0.06));
  const frame = piece(frameF, [-2.8, -0.12, fz - 0.2, 2.8, 2.7, fz + 0.2], 0xe8dfd0, { seed: 5, lumps: 0.6, floor: null, detail: 32 });
  world.add(frame);

  // Outside: a pale rainy sky and soft dark trees seen through the glass.
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.5), new THREE.MeshBasicMaterial({ color: 0xaab8be }));
  outside.position.set(0, 1.3, fz - 0.3); world.add(outside);
  for (const [x, y, r, c] of [[-1.7, 0.6, 0.85, 0x93a4a3], [-0.5, 0.45, 0.75, 0x9fb0ae], [0.9, 0.7, 0.95, 0x8fa19f], [2.0, 0.5, 0.8, 0xa3b3b2], [0.2, 2.2, 0.7, 0xb4c1c5]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, fz - 0.2); m.scale.y = 0.8; world.add(m);
  }
  // Glass: a faint sheet.
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2 * W - 0.2, H - 0.1), new THREE.MeshBasicMaterial({ color: 0xdfeaf0, transparent: true, opacity: 0.16, depthWrite: false }));
  glass.position.set(0, 0.06 + H / 2, fz + 0.02); world.add(glass);

  // Rain drops on the glass: shared drop geometry, cloned.
  const dropG = piece(sd.ellipsoid(0, 0, 0, 0.035, 0.048, 0.02), [-0.1, -0.12, -0.06, 0.1, 0.12, 0.06], 0xffffff, { seed: 40, lumps: 0.2, dents: 0, detail: 90, floor: null, material: { shine: 1, prints: 0, detail: 0.1, wax: 1.6 } });
  const streakG = piece(sd.capsule([0, 0.0, 0], [0, 0.28, 0], 0.03, 0.012), [-0.08, -0.1, -0.06, 0.08, 0.4, 0.06], 0xf4faff, { seed: 41, lumps: 0.2, dents: 0, detail: 120, floor: null, material: { shine: 1, prints: 0, detail: 0.1, wax: 1.6 } });
  const dm = new THREE.MeshStandardMaterial({ color: 0xf2f8fb, emissive: 0x8fa6b2, roughness: 0.2 }); dropG.material = dm; streakG.material = dm;
  const gw = 2 * W - 0.5, gy0 = 0.25, gh = H - 0.35;
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const still = [];
  for (let i = 0; i < 46; i++) {
    const d = dropG.clone(); const k = 0.6 + rnd() * 0.9;
    d.scale.set(k, k * (0.9 + rnd() * 0.5), 1); d.position.set((rnd() - 0.5) * gw, gy0 + rnd() * gh, fz + 0.05);
    world.add(d); still.push(d);
  }
  const runners = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); const head = dropG.clone(), tail = streakG.clone();
    head.scale.setScalar(1.25); tail.position.y = 0.03; g.add(tail, head);
    const x = -gw / 2 + (i + 0.5) * gw / 9 + (rnd() - 0.5) * 0.15;
    g.position.z = fz + 0.06; world.add(g);
    runners.push({ g, x, ph: rnd(), cyc: i % 3 === 0 ? 1 : 2, wob: rnd() * 6 });
  }

  // The cat, asleep in a loaf, turned three-quarters to the camera.
  const cat = kit.critter({ pose: 'loaf', ears: 'cat', muzzle: 0.1, tail: 'thin', eyes: 'closed', plump: 1.25, stripes: 0.8, seed: 3,
    colors: { coat: 0xc98a52, belly: 0xf1e2cb, stripe: 0x7c4a2a, ear: 0xe3a89a, nose: 0xd98c88 } });
  cat.group.scale.setScalar(2.1); cat.group.rotation.y = -1.05; cat.group.position.set(-0.1, 0, 0.3);
  world.add(cat.group);

  // A little clay pot with a plant on the sill, left foreground.
  const pot = piece(op.carve(0.03, sd.cylinder(0, 0.2, 0, 0.26, 0.2, 0.08), sd.cylinder(0, 0.42, 0, 0.19, 0.08, 0.03)), [-0.4, -0.02, -0.4, 0.4, 0.5, 0.4], 0xb86a4e, { seed: 11, floor: 0 });
  pot.position.set(-1.9, 0, 0.35); world.add(pot);
  const leaf = piece(op.scale(sd.ellipsoid(0, 0.3, 0, 0.07, 0.3, 0.025), 1, 1, 1), [-0.15, -0.05, -0.1, 0.15, 0.7, 0.1], 0x7a9a63, { seed: 12, floor: null, detail: 90 });
  for (let i = 0; i < 7; i++) { const l = leaf.clone(); const a = i * 0.9; l.rotation.set(0.5 * Math.cos(a), a, -0.45 * Math.sin(a) - 0.3); l.position.set(-1.9, 0.38, 0.35); l.scale.setScalar(0.9 + 0.1 * (i % 3)); world.add(l); }

  // Curtain on the right: soft folds, out of focus.
  const curtF = op.folds(sd.box(0, 1.3, 0, 0.42, 1.35, 0.1, 0.05), [1, 0, 0], 0.22, 0.05);
  const curt = piece(curtF, [-0.6, -0.1, -0.25, 0.6, 2.8, 0.25], 0xc8a48f, { seed: 14, floor: null, detail: 30, material: { fast: true } });
  curt.position.set(2.35, 0.1, -0.35); world.add(curt);

  const ear = cat.head;
  return {
    resize: fit,
    update(t) {
      const sec = 6;
      kit.squash(cat.body, 1 + 0.018 * Math.sin(2 * Math.PI * t / 3));
      cat.head.rotation.z = -0.22 + 0.02 * Math.sin(2 * Math.PI * t / 3);
      for (const r of runners) {
        const u = ((t / sec) * r.cyc + r.ph) % 1;
        // slow, sticky runs: hold, then slide, on twos
        const k = u < 0.5 ? u * 0.3 : 0.15 + (u - 0.5) * 1.7;
        r.g.position.set(r.x + Math.sin(u * 6.28 + r.wob) * 0.02, gy0 + gh * (1 - Math.min(1, k)), fz + 0.06);
        r.g.visible = u < 0.98;
      }
    },
  };
}
