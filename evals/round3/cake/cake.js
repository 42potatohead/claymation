// "Birthday cake, flickering candles, still, studio light"
export const meta = {
  size: [1280, 720], seconds: 2, fps: 12, loop: true, light: 'studio', set: { backdrop: 0xe9d3c0, size: 6 },
  lens: { focus: 0.5, band: 0.26, blur: 2 },
};
export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 1.15, 0], dir: [0, 0.42, 1], width: 5.6, height: 3.5, fov: 30 });
  fit(aspect);

  // plate
  const plate = piece(op.blend(0.05, sd.cylinder(0, 0.07, 0, 1.75, 0.07, 0.05), sd.coil(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.2832) * 1.72, 0.14, Math.sin(i / 24 * 6.2832) * 1.72]), 0.09)),
    [-1.95, 0, -1.95, 1.95, 0.3, 1.95], 0x8fb5c9, { seed: 1, detail: 40 });
  scene.add(plate);

  // cake tiers (sponge)
  const t1 = sd.cylinder(0, 0.5, 0, 1.2, 0.42, 0.12);
  const t2 = sd.cylinder(0, 1.2, 0, 0.78, 0.36, 0.12);
  const sponge = piece(op.blend(0.08, t1, t2), [-1.4, 0.1, -1.4, 1.4, 1.65, 1.4], 0xe8b878, { seed: 2, floor: 0.14, flats: 10, detail: 48 });
  scene.add(sponge);
  // icing skins
  const ice1 = piece(op.skin(t1, op.union(sd.box(0, 0.88, 0, 2, 0.14, 2, 0.05)), 0.07, 0.05), [-1.4, 0.55, -1.4, 1.4, 1.1, 1.4], 0xf6e6e8, { seed: 3, detail: 56 });
  const ice2 = piece(op.skin(t2, sd.box(0, 1.56, 0, 2, 0.14, 2, 0.05), 0.07, 0.05), [-1, 1.2, -1, 1, 1.75, 1], 0xf6e6e8, { seed: 4, detail: 56 });
  scene.add(ice1, ice2);
  // drips on lower tier
  const drips = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.2832 + 0.2, L = 0.14 + 0.1 * ((i * 7) % 3);
    drips.push(sd.capsule([Math.cos(a) * 1.2, 0.86, Math.sin(a) * 1.2], [Math.cos(a) * 1.22, 0.86 - L, Math.sin(a) * 1.22], 0.075, 0.06));
  }
  scene.add(piece(op.blend(0.05, ...drips), [-1.45, 0.4, -1.45, 1.45, 1.0, 1.45], 0xf6e6e8, { seed: 5, detail: 56 }));
  // rope border of pink coils at tier base and top
  const ring = (r, y, n = 36) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.2832) * r, y + 0.02 * Math.sin(i * 1.7), Math.sin(i / n * 6.2832) * r]);
  scene.add(piece(sd.coil(ring(1.2, 0.2), 0.09, 0.09), [-1.4, 0.05, -1.4, 1.4, 0.4, 1.4], 0xe58aa0, { seed: 6, detail: 56, floor: 0.14 }));
  scene.add(piece(sd.coil(ring(0.78, 0.88), 0.07, 0.07), [-1, 0.7, -1, 1, 1.05, 1], 0xe58aa0, { seed: 7, detail: 56 }));
  // dots (sprinkle-ish) on the lower tier
  const dotMat = [0xe58aa0, 0x7fb89a, 0xf2c14e];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.2832 + 0.1, d = piece(sd.ellipsoid(0, 0, 0, 0.1, 0.07, 0.1), [-0.15, -0.1, -0.15, 0.15, 0.1, 0.15], dotMat[i % 3], { seed: 30 + i, lumps: 0.4, dents: 0, detail: 70 });
    d.position.set(Math.cos(a) * 1.19, 0.58, Math.sin(a) * 1.19); d.lookAt(Math.cos(a) * 3, 0.58, Math.sin(a) * 3); scene.add(d);
  }
  // cherries on top
  const cherry = (x, z, s) => { const c = piece(sd.sphere(0, 0, 0, 0.14), [-0.2, -0.2, -0.2, 0.2, 0.2, 0.2], 0xc2303a, { seed: 40 + s, detail: 70, dents: 1, material: { shine: 0.7 } }); c.position.set(x, 1.7, z); scene.add(c); };
  // candles
  const flames = [];
  const cols = [0x7fb89a, 0xf2c14e, 0xe58aa0, 0x8fb5c9, 0xf2c14e];
  const flameGeo = (() => {
    const g = kit.sculpt(sd.drop(0, 0, 0, 0.075, 0.012, 0.26), [-0.14, -0.1, -0.14, 0.14, 0.34, 0.14], { ao: 0, detail: 120 });
    const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const h = Math.min(1, Math.max(0, (p.getY(i) + 0.05) / 0.25)); c.push(1, 0.92 - 0.5 * h, 0.55 - 0.5 * h); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  })();
  const flameMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const pos = [[-0.42, 0.1], [0.38, 0.25], [0, -0.38], [0.05, 0.28], [-0.1, 0.0]];
  const cp = [[-0.42, 0.12], [0.4, 0.2], [0.0, -0.4], [-0.15, 0.35], [0.12, -0.05]];
  cp.forEach(([x, z], i) => {
    const c = piece(sd.capsule([0, 0, 0], [0, 0.55, 0], 0.07, 0.065), [-0.15, -0.05, -0.15, 0.15, 0.62, 0.15], cols[i], { seed: 50 + i, detail: 80, dents: 1 });
    c.position.set(x, 1.62, z); c.rotation.z = 0.04 * (i - 2); scene.add(c);
    const wick = piece(sd.capsule([0, 0, 0], [0, 0.1, 0], 0.016, 0.012), [-0.05, -0.02, -0.05, 0.05, 0.14, 0.05], 0x3a2a24, { seed: 70 + i, detail: 120, dents: 0, lumps: 0.2 });
    wick.position.set(x, 2.15, z); scene.add(wick);
    const f = new THREE.Mesh(flameGeo, flameMat); f.position.set(x, 2.2, z); scene.add(f); flames.push(f);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), kit.glow(0xffc070, { strength: 0.22, edge: 3 })); gl.position.set(x, 2.3, z); scene.add(gl);
  });
  const L = new THREE.PointLight(0xffa040, 0.3, 1.6, 2); L.position.set(0, 2.4, 0.5); scene.add(L);

  // cherries around the top edge of the upper tier
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.3; cherry(Math.cos(a) * 0.62 * 1.0, Math.sin(a) * 0.62, i); }
  // gift box behind-left, party hat front-right
  const gift = piece(op.blend(0.03, sd.box(0, 0.35, 0, 0.45, 0.35, 0.45, 0.08), sd.box(0, 0.72, 0, 0.5, 0.08, 0.5, 0.05)), [-0.6, 0, -0.6, 0.6, 0.9, 0.6], 0x7fb89a, { seed: 91 });
  gift.position.set(-2.3, 0, -1.6); gift.rotation.y = 0.5; scene.add(gift);
  const rib = piece(op.union(sd.box(0, 0.4, 0, 0.1, 0.4, 0.5, 0.04), sd.box(0, 0.4, 0, 0.5, 0.4, 0.1, 0.04)), [-0.6, 0.3, -0.6, 0.6, 0.85, 0.6], 0xf2c14e, { seed: 92, dents: 0 });
  rib.position.copy(gift.position); rib.rotation.y = 0.5; rib.scale.set(1.02, 1.02, 1.02); scene.add(rib);
  const hat = piece(sd.cone(0, 0, 0, 0.4, 0.04, 0.9, 0.05), [-0.5, -0.05, -0.5, 0.5, 1, 0.5], 0xe58aa0, { seed: 93 });
  hat.position.set(2.3, 0, -0.6); scene.add(hat);
  const pom = piece(sd.sphere(0, 0, 0, 0.1), [-0.15, -0.15, -0.15, 0.15, 0.15, 0.15], 0xf2c14e, { seed: 94, detail: 80 });
  pom.position.set(2.3, 0.9, -0.6); scene.add(pom);

  return {
    resize: fit,
    update(t, frame) {
      flames.forEach((f, i) => {
        const k = Math.sin((frame * 2.1 + i * 1.7)) * 0.5 + Math.sin(frame * 3.7 + i) * 0.3;
        f.scale.set(1 - 0.12 * k, 1 + 0.25 * k, 1 - 0.12 * k); f.rotation.z = 0.18 * Math.sin(frame * 1.9 + i * 2.3); f.rotation.x = 0.1 * Math.sin(frame * 2.7 + i);
      });
    },
  };
}
