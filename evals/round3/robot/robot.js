// "Tiny robot watering a plant, 4 s loop, square"
export const meta = {
  size: [1080, 1080], fps: 12, seconds: 4, loop: true, light: 'morning',
  set: { backdrop: 0xe8d3b8, size: 5 },
  lens: { focus: 0.5, band: 0.26, blur: 2 },
};

export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece, eye } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0.0, 0.5, 0], dir: [0, 0.75, 3.6], width: 3.5, height: 2.7 });
  fit(aspect);

  // ---- robot (origin at feet), faces +z, turned toward the plant
  const robot = new THREE.Group();
  const torso = sd.box(0, 0.5, 0, 0.3, 0.27, 0.24, 0.12);
  const body = piece(torso, [-0.45, 0.05, -0.4, 0.45, 0.95, 0.4], 0x8fb3c7, { seed: 2, floor: null });
  const panel = piece(op.skin(torso, sd.box(0, 0.48, 0.2, 0.17, 0.14, 0.12, 0.05), 0.035, 0.04), [-0.3, 0.2, 0, 0.3, 0.8, 0.4], 0xf0d27a, { seed: 3, lumps: 0.5, floor: null });
  const legs = piece(op.union(sd.capsule([-0.15, 0.12, 0], [-0.15, 0.3, 0], 0.09), sd.capsule([0.15, 0.12, 0], [0.15, 0.3, 0], 0.09)), [-0.3, 0, -0.15, 0.3, 0.45, 0.15], 0x6e8a9c, { seed: 4, floor: 0 });
  const feet = piece(op.union(sd.ellipsoid(-0.15, 0.06, 0.05, 0.14, 0.07, 0.19), sd.ellipsoid(0.15, 0.06, 0.05, 0.14, 0.07, 0.19)), [-0.4, 0, -0.2, 0.4, 0.2, 0.35], 0xd9694a, { seed: 5, floor: 0 });
  const head = new THREE.Group(); head.position.set(0, 0.7, 0.02);
  const hshape = sd.box(0, 0.26, 0, 0.36, 0.26, 0.3, 0.2);
  head.add(piece(hshape, [-0.5, -0.05, -0.45, 0.5, 0.6, 0.45], 0x9cc0d4, { seed: 6, floor: null }));
  head.add(piece(op.skin(hshape, sd.box(0, 0.26, 0.3, 0.26, 0.17, 0.12, 0.08), 0.03, 0.04), [-0.4, 0.05, 0.05, 0.4, 0.5, 0.45], 0x4f6572, { seed: 7, lumps: 0.4, floor: null }));
  for (const s of [-1, 1]) { const e = eye(0.1, { pupilSize: 0.6 }); e.position.set(s * 0.15, 0.27, 0.31); e.rotation.y = s * 0.12; head.add(e); }
  head.add(piece(sd.capsule([0, 0.5, 0], [0.05, 0.78, 0], 0.025, 0.02), [-0.1, 0.4, -0.1, 0.15, 0.85, 0.1], 0x6e8a9c, { seed: 8, detail: 120, floor: null }));
  const ball = piece(sd.sphere(0, 0, 0, 0.065), [-0.1, -0.1, -0.1, 0.1, 0.1, 0.1], 0xd9694a, { seed: 9, floor: null });
  ball.position.set(0.05, 0.84, 0); head.add(ball);
  for (const s of [-1, 1]) { const ear = piece(sd.cylinder(0, 0, 0, 0.08, 0.04, 0.03), [-0.15, -0.1, -0.15, 0.15, 0.1, 0.15], 0xd9694a, { seed: 10, floor: null }); ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.38, 0.26, 0); head.add(ear); }
  // arms
  const armL = piece(sd.capsule([0, 0, 0], [-0.1, -0.25, 0.05], 0.08, 0.09), [-0.3, -0.4, -0.15, 0.15, 0.15, 0.2], 0x6e8a9c, { seed: 11, floor: null });
  armL.position.set(-0.27, 0.6, 0);
  const armR = new THREE.Group(); armR.position.set(0.27, 0.55, 0.05);
  armR.add(piece(sd.capsule([0, 0, 0], [0.22, 0.02, 0.18], 0.08, 0.09), [-0.15, -0.15, -0.15, 0.4, 0.2, 0.4], 0x6e8a9c, { seed: 12, floor: null }));
  // watering can, on the hand
  const can = new THREE.Group(); can.position.set(0.42, 0.0, 0.2); armR.add(can);
  const canBody = sd.cylinder(0, 0, 0, 0.17, 0.14, 0.05);
  can.add(piece(op.blend(0.04, canBody, sd.capsule([0.12, 0.0, 0], [0.4, 0.17, 0], 0.045, 0.035)), [-0.25, -0.25, -0.25, 0.55, 0.35, 0.25], 0xe8a23c, { seed: 13, floor: null }));
  can.add(piece(sd.coil([[-0.14, 0.1, 0], [-0.3, 0.2, 0], [-0.3, 0.02, 0], [-0.15, -0.05, 0]], 0.03, 0.03), [-0.4, -0.15, -0.1, 0, 0.3, 0.1], 0xe8a23c, { seed: 14, floor: null, detail: 80 }));
  const rose = piece(sd.cylinder(0, 0, 0, 0.06, 0.02, 0.01), [-0.1, -0.1, -0.1, 0.1, 0.1, 0.1], 0xc8821f, { seed: 15, floor: null, detail: 90 });
  rose.position.set(0.41, 0.18, 0); rose.rotation.z = -0.7; can.add(rose);
  can.rotation.z = 0; // tilted in update
  robot.add(body, panel, legs, feet, head, armL, armR);
  robot.scale.setScalar(1.15);
  robot.position.set(-0.85, 0, 0); robot.rotation.y = 0.35;
  scene.add(robot);

  // ---- plant in pot
  const plant = new THREE.Group(); plant.position.set(0.85, 0, 0.1);
  const potS = op.carve(0.04, sd.cylinder(0, 0.2, 0, 0.3, 0.2, 0.08), sd.cylinder(0, 0.5, 0, 0.23, 0.22, 0.05));
  plant.add(piece(potS, [-0.4, 0, -0.4, 0.4, 0.45, 0.4], 0xc9654b, { seed: 20, floor: 0 }));
  plant.add(piece(sd.coil([[-0.29, 0.38, 0], [-0.15, 0.38, 0.25], [0.15, 0.38, 0.25], [0.29, 0.38, 0], [0.15, 0.38, -0.25], [-0.15, 0.38, -0.25], [-0.29, 0.38, 0.0]], 0.04, 0.04), [-0.4, 0.28, -0.4, 0.4, 0.48, 0.4], 0xd77a5c, { seed: 21, floor: null }));
  plant.add(piece(sd.cylinder(0, 0.4, 0, 0.23, 0.04, 0.03), [-0.3, 0.3, -0.3, 0.3, 0.5, 0.3], 0x6b4a36, { seed: 22, floor: null }));
  const stems = new THREE.Group(); stems.position.y = 0.42; plant.add(stems);
  const leaf = piece(op.intersect(sd.ellipsoid(0, 0, 0, 0.2, 0.05, 0.1), sd.box(0, 0, 0, 0.3, 0.2, 0.3, 0.02)), [-0.3, -0.12, -0.2, 0.3, 0.12, 0.2], 0x7fae58, { seed: 23, floor: null });
  const leaves = [];
  const mkLeaf = (x, y, z, ry, rz, sc, seed) => { const l = piece(sd.ellipsoid(0, 0, 0, 0.2, 0.05, 0.11), [-0.3, -0.12, -0.2, 0.3, 0.12, 0.2], seed % 2 ? 0x7fae58 : 0x93bd62, { seed, floor: null }); l.position.set(x, y, z); l.rotation.set(0, ry, rz); l.scale.setScalar(sc); stems.add(l); leaves.push({ l, rz, ry, sc }); };
  const stem = piece(op.union(sd.capsule([0, 0, 0], [0, 0.45, 0.02], 0.045, 0.035), sd.capsule([0, 0.2, 0], [-0.2, 0.42, 0], 0.03, 0.025), sd.capsule([0, 0.25, 0], [0.22, 0.46, 0], 0.03, 0.025)), [-0.3, -0.05, -0.1, 0.35, 0.6, 0.15], 0x5f9244, { seed: 24, floor: null, detail: 80 });
  stems.add(stem);
  mkLeaf(0.05, 0.54, 0.02, 0.3, 0.5, 1.2, 25); mkLeaf(-0.25, 0.46, 0, 3.3, 0.35, 1.1, 26); mkLeaf(0.3, 0.5, 0, -0.2, -0.3, 1.15, 27); mkLeaf(-0.06, 0.34, 0.08, 1.9, -0.4, 0.9, 28);
  scene.add(plant);

  // ---- floor pebble + small flower for depth
  const peb = piece(sd.ellipsoid(0, 0.1, 0, 0.26, 0.12, 0.2), [-0.35, -0.05, -0.3, 0.35, 0.25, 0.3], 0xa59a8e, { seed: 30 });
  peb.position.set(-1.05, 0, 0.7); scene.add(peb);
  const peb2 = piece(sd.ellipsoid(0, 0.1, 0, 0.2, 0.1, 0.18), [-0.3, -0.05, -0.3, 0.3, 0.2, 0.3], 0xb5aa9c, { seed: 31 });
  peb2.position.set(0.4, 0, -0.8); scene.add(peb2);
  const fl = new THREE.Group(); fl.position.set(-0.2, 0, 0.75);
  fl.add(piece(sd.capsule([0, 0, 0], [0, 0.3, 0], 0.035, 0.03), [-0.1, -0.05, -0.1, 0.1, 0.4, 0.1], 0x5f9244, { seed: 32, detail: 100 }));
  const fh = piece(sd.sphere(0, 0, 0, 0.1), [-0.15, -0.15, -0.15, 0.15, 0.15, 0.15], 0xf0b8c0, { seed: 33, floor: null }); fh.position.y = 0.34; fl.add(fh);
  scene.add(fl);

  // ---- water drops
  const dropGeo = piece(sd.drop(0, 0, 0, 0.032, 0.008, 0.06), [-0.06, -0.06, -0.06, 0.06, 0.12, 0.06], 0x8cc8e8, { seed: 40, floor: null, detail: 150, dents: 0, material: { shine: 0.8 } });
  const drops = [];
  for (let i = 0; i < 6; i++) { const d = dropGeo.clone(); scene.add(d); drops.push(d); }

  const T = 4, tmp = new THREE.Vector3();
  return {
    resize: fit,
    update(t) {
      const p = t / T, w = Math.sin(p * 2 * Math.PI);
      const tilt = kit.ease.inOut(0.5 + 0.5 * Math.sin((p - 0.25) * 2 * Math.PI));
      can.rotation.z = -0.55 * tilt;
      armR.rotation.z = 0.12 * tilt;
      head.rotation.y = 0.15 * Math.sin(p * 2 * Math.PI); head.rotation.z = 0.04 * Math.sin(p * 4 * Math.PI);
      const b = 1 + 0.015 * Math.sin(p * 4 * Math.PI);
      kit.squash(robot, b);
      robot.scale.multiplyScalar(1); // squash sets scale; keep size
      // plant sways, perks up when watered
      stems.rotation.z = 0.04 * Math.sin((p - 0.1) * 2 * Math.PI);
      leaves.forEach((o, i) => { o.l.rotation.z = o.rz + 0.12 * Math.sin((p * 2 + i * 0.25) * Math.PI) * (i % 2 ? 1 : -1) + 0.08 * tilt; });
      // drops: from rose, fall to plant
      robot.updateMatrixWorld(true);
      rose.getWorldPosition(tmp);
      drops.forEach((d, i) => {
        const ph = ((p * 2 + i / 6) % 1);               // period 2 s
        const on = tilt > 0.35;
        d.visible = on;
        const x0 = tmp.x, y0 = tmp.y, z0 = tmp.z;
        d.position.set(x0 + (0.95 - x0) * ph * 0.9 + 0.05 * Math.sin(i), y0 - ph * ph * (y0 - 0.95) , z0 + (0.1 - z0) * ph);
        d.scale.setScalar(0.7 + 0.5 * (1 - ph));
      });
    },
  };
}
