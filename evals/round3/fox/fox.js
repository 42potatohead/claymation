// "A red fox curled up asleep under a tree, autumn leaves scattered around, a still."
export const meta = {
  size: [1280, 720], seconds: 2, light: 'golden', set: { backdrop: 0xe6cfae, size: 7 },
  lens: { focus: 0.55, band: 0.24, blur: 2.5 },
};
export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 0.6, 0], dir: [0, 0.5, 1], width: 4.6, height: 2.6 });
  fit(aspect);

  const fox = kit.critter({ pose: 'curl', ears: 'fox', muzzle: 0.9, tail: 'brush',
    colors: { coat: 0xd2692f, belly: 0xf3e8d6, points: 0x3d2c25 } });
  fox.group.scale.setScalar(1.9); fox.group.rotation.y = 0.35; scene.add(fox.group);

  // Tree trunk behind, plain lathe with a root flare, out of focus.
  const prof = [[1.0,0],[0.75,0.35],[0.55,1.2],[0.5,3],[0.48,5]].map(([x,y]) => new THREE.Vector2(x, y));
  const mat = kit.clay(0x7a5638);
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), mat);
  trunk.position.set(-0.3, 0, -1.7); trunk.scale.set(1, 1, 0.9); scene.add(trunk);
  const trunk2 = trunk.clone(); trunk2.position.set(3.2, 0, -3.5); trunk2.scale.set(0.8, 1, 0.8); scene.add(trunk2);

  // Leaves: three variants, cloned in autumn colours.
  const leafShape = (s) => op.intersect(sd.ellipsoid(0, 0.05, 0.06 * s, 0.22 * s, 0.045, 0.13 * s), sd.ellipsoid(0, 0.05, -0.06 * s, 0.22 * s, 0.045, 0.13 * s));
  const cols = [0xc9462c, 0xe0912f, 0xb5632a, 0xd9b13b, 0x8f3b24];
  const base = [0, 1, 2].map((i) => piece(leafShape(1 + i * 0.12), [-0.35, -0.02, -0.25, 0.35, 0.15, 0.25], cols[i], { seed: 40 + i, lumps: 0.5, dents: 0, floor: 0, detail: 80 }));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const a = rnd() * Math.PI * 2, r = 0.8 + Math.pow(rnd(), 1.6) * 3.0;
    const x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r * 0.75 + 0.3;
    if (Math.abs(x) < 1.15 && z > -0.8 && z < 0.8) continue;
    const l = base[i % 3].clone(); l.material = kit.clay(cols[Math.floor(rnd() * cols.length)]);
    const s = 0.5 + rnd() * 0.35 + (z > 1.3 ? 0.35 : 0);
    l.scale.set(s, s, s); l.position.set(x, -0.015, z); l.rotation.y = rnd() * 6.28; scene.add(l);
  }
  return { resize: fit, update(t) { kit.squash(fox.body, 1 + 0.015 * Math.sin(t * Math.PI)); } };
}
