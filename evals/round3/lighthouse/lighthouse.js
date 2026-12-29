// "Lighthouse on a rock, waves, night, 9:16 reel": a clay lighthouse on a lumpy rock in a rolling night sea, its lamp lit and a beam sweeping round, a moon and stars behind.
export const meta = {
  size: [1080, 1920], seconds: 4, light: 'night',
  set: { backdrop: 0x2c3a5c, size: 9, back: 6, shadowSize: 3.2 },
  lens: { focus: 0.52, band: 0.2, blur: 3.2 },
};

export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 1.5, 0], dir: [0, 0.32, 1], tallDir: [0, 0.3, 1],
    width: 5.2, height: 3.4, tallWidth: 3.6, tallHeight: 6.4, tallTarget: [0, 1.7, 0], fov: 30, tallFov: 32 });
  fit(aspect);
  const world = new THREE.Group(); scene.add(world);

  // Sea
  const ocean = kit.sea({ width: 14, depth: 12, loop: meta.seconds, spacing: 0.06,
    colors: { deep: 0x14284a, mid: 0x27487a, crest: 0x6f93bd, foam: 0xe4eaf0 },
    swells: [{ dir: [0.1, 1], length: 1.8, height: 0.2, sharp: 0.8, lean: 0.6, turns: 2 },
             { dir: [-0.5, 1], length: 1.05, height: 0.08, turns: 3 },
             { dir: [0.6, 1], length: 0.7, height: 0.04, turns: 4 }],
    shores: [{ x: 0, z: 0, r: 1.15 }] });
  ocean.mesh.position.set(0, 0, -1.5); scene.add(ocean.mesh);
  const sx = 0, sz = 1.5; // rock position in the sea's own coords: world (0,0,0) = sea (0, 1.5)
  ocean.mesh.position.set(0, 0, 0);

  // Rock: lumpy blob cluster
  const rockF = op.blend(0.25,
    sd.ellipsoid(0, 0.3, 0, 1.0, 0.65, 0.85), sd.ellipsoid(-0.55, 0.2, 0.3, 0.55, 0.45, 0.5),
    sd.ellipsoid(0.6, 0.2, 0.25, 0.5, 0.4, 0.45), sd.ellipsoid(0.15, 0.7, -0.1, 0.55, 0.45, 0.5), sd.ellipsoid(-0.9, 0.12, -0.2, 0.4, 0.3, 0.4), sd.ellipsoid(0.95, 0.1, -0.3, 0.35, 0.28, 0.4), sd.ellipsoid(0.2, 0.15, 0.75, 0.45, 0.3, 0.3), sd.ellipsoid(-0.45, 0.62, 0.35, 0.3, 0.35, 0.28), sd.ellipsoid(0.55, 0.55, 0.2, 0.28, 0.32, 0.3));
  const rock = piece(op.intersect(rockF, sd.box(0, 0.6, 0, 3, 0.6, 3, 0.01)), [-1.7, -0.02, -1.2, 1.7, 1.25, 1.2], 0xa8977f, { seed: 5, lumps: 2.2, dents: 8, flats: 16, detail: 56, floor: null });
  world.add(rock);

  // Tower: tapered, white with red bands cut as slices
  const tw = (cy, h) => sd.cone(0, cy, 0, 0.5, 0.3, h, 0.05);
  const tower = sd.cone(0, 0.8, 0, 0.5, 0.3, 2.2, 0.06);
  const slice = (y0, y1) => sd.box(0, (y0 + y1) / 2, 0, 1, (y1 - y0) / 2, 1, 0.005);
  const bandsRegion = op.union(slice(1.2, 1.7), slice(2.2, 2.7));
  const towerW = piece(op.intersect(tower, op.union(slice(0, 1.2), slice(1.7, 2.2), slice(2.7, 4))), [-0.6, 0.7, -0.6, 0.6, 3.1, 0.6], 0xfff4dc, { seed: 8, lumps: 0.8, dents: 3, detail: 80, floor: null });
  const towerR = piece(op.intersect(tower, bandsRegion), [-0.6, 0.7, -0.6, 0.6, 3.1, 0.6], 0xc2493f, { seed: 9, lumps: 0.8, dents: 3, detail: 80, floor: null });
  const lh = new THREE.Group(); lh.add(towerW, towerR);
  // gallery
  const gallery = piece(sd.cylinder(0, 3.02, 0, 0.42, 0.045, 0.03), [-0.5, 2.9, -0.5, 0.5, 3.15, 0.5], 0x4a4650, { seed: 10, detail: 90, floor: null });
  const railPts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2; railPts.push([Math.cos(a) * 0.4, 3.12, Math.sin(a) * 0.4]); }
  const rail = piece(sd.coil(railPts, 0.022, 0.022), [-0.48, 3.05, -0.48, 0.48, 3.2, 0.48], 0x4a4650, { seed: 11, detail: 160, floor: null });
  // lantern room (glass = glowing)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false });
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.34, 20), lampMat); lamp.position.y = 3.07 + 0.17;
  const frame = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; frame.push(piece(sd.capsule([0, 0, 0], [0, 0.36, 0], 0.03, 0.03), [-0.06, -0.05, -0.06, 0.06, 0.41, 0.06], 0x4a4650, { seed: 12 + i, detail: 140, floor: null, dents: 0 })); frame[i].position.set(Math.cos(a) * 0.22, 3.07, Math.sin(a) * 0.22); }
  const roof = piece(sd.cone(0, 0, 0, 0.3, 0.03, 0.34, 0.05), [-0.4, -0.05, -0.4, 0.4, 0.42, 0.4], 0xc2493f, { seed: 16, detail: 110, floor: null });
  roof.position.y = 3.39;
  const roofBall = piece(sd.sphere(0, 0, 0, 0.05), [-0.1, -0.1, -0.1, 0.1, 0.1, 0.1], 0x4a4650, { seed: 17, detail: 200, floor: null, dents: 0 }); roofBall.position.y = 3.78;
  // door and window
  const door = piece(sd.box(0, 0, 0, 0.1, 0.17, 0.05, 0.04), [-0.2, -0.25, -0.1, 0.2, 0.25, 0.1], 0x7a4a2e, { seed: 18, detail: 120, floor: null, dents: 0 });
  door.position.set(0, 1.0, 0.46);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.03), lampMat); win.position.set(0, 2.0, 0.405);
  lh.add(gallery, rail, lamp, ...frame, roof, roofBall, door, win);
  lh.position.set(0, 0.1, 0); world.add(lh);

  // lamp light + beams
  const lampLight = new THREE.PointLight(0xffc060, 0.7, 3.2, 2); lampLight.position.set(0, 3.6, 0.5); world.add(lampLight);
  const beamGeo = new THREE.ConeGeometry(0.55, 4.2, 28, 8, true); beamGeo.rotateZ(Math.PI / 2); beamGeo.translate(2.1, 0, 0);
  const bp = beamGeo.attributes.position, fade = [];
  for (let i = 0; i < bp.count; i++) { const f = Math.max(0, 1 - bp.getX(i) / 4.2) ** 1.5; fade.push(f, f, f); }
  beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(fade, 3));
  const beamPivot = new THREE.Group(); beamPivot.position.set(0, 3.25, 0);
  const b1 = new THREE.Mesh(beamGeo, kit.glow(0xffe6a8, { strength: 0.4, edge: 3.5, vertexColors: true })); beamPivot.add(b1);
  const b2 = b1.clone(); b2.rotation.y = Math.PI; beamPivot.add(b2);
  world.add(beamPivot);

  const cool = new THREE.PointLight(0x9db8ff, 1.2, 9, 2); cool.position.set(-1.5, 2.5, 3.5); world.add(cool);
  // Moon and stars (not clay: light)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), new THREE.MeshBasicMaterial({ color: 0xf3ecd2, toneMapped: false }));
  moon.position.set(-1.0, 4.6, -5); scene.add(moon);
  const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 16), kit.glow(0xcfd8f0, { strength: 0.22, edge: 3 })); moonHalo.position.copy(moon.position); scene.add(moonHalo);
  const stars = [];
  for (let i = 0; i < 22; i++) {
    const r = 0.015 + 0.012 * ((i * 7) % 3) / 2;
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c8, toneMapped: false }));
    s.position.set(-2.8 + ((i * 37) % 100) / 100 * 5.6, 3.8 + ((i * 53) % 100) / 100 * 3.2, -5.2); stars.push(s); scene.add(s);
  }
  // Foreground rocks
  const fr = piece(op.blend(0.15, sd.ellipsoid(0, 0.2, 0, 0.7, 0.35, 0.5), sd.ellipsoid(0.5, 0.15, 0.1, 0.4, 0.25, 0.35)), [-0.9, -0.02, -0.7, 1.1, 0.7, 0.7], 0x5a5660, { seed: 30, lumps: 1.4, dents: 4, detail: 48, floor: null });
  fr.position.set(-1.5, -0.05, 2.4); scene.add(fr);
  const fr2 = fr.clone(); fr2.scale.set(0.8, 1, 0.8); fr2.position.set(1.4, -0.05, 2.0); fr2.rotation.y = 2; scene.add(fr2);

  return {
    resize: fit,
    update(t) {
      ocean.pose(t);
      beamPivot.rotation.y = -(t / meta.seconds) * Math.PI;   // two beams, half a turn per loop
      
      stars.forEach((s, i) => { s.scale.setScalar(1 + 0.25 * Math.sin(t * Math.PI * 2 / meta.seconds * 2 + i)); });
    },
  };
}
