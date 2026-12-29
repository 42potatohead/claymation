// "Bread rising in a little oven, bakery hero": a small teal clay oven with its mouth open, three loaves puffing up
// on a tray in the warm glow, steam from the chimney, a flour sack and a rolling pin out front.
export const meta = {
  size: [1280, 720], fps: 12, seconds: 4, loop: true, light: 'golden', set: { backdrop: 0xf1d9bb, size: 6 },
  lens: { focus: 0.5, band: 0.26, blur: 2.2 },
};
export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece, eye } = kit;
  const fit = (a) => kit.frame(camera, a, { target: [0, 1.3, 0.3], dir: [0, 0.5, 1], width: 5.0, height: 3.3, tallDir: [0, 0.6, 1], tallWidth: 5.2, tallHeight: 4.2, tallTarget: [0, 1.0, 0.4] });
  fit(aspect);

  // The oven: a rounded block with a mouth carved in, painted darker inside.
  const shell = sd.box(0, 1.0, 0, 1.3, 1.0, 0.8, 0.22);
  const mouth = sd.box(0, 1.0, 0.5, 0.95, 0.66, 0.85, 0.1);
  const ovenShape = op.carve(0.06, shell, mouth);
  const inside = sd.box(0, 1.0, 0.5, 1.0, 0.7, 0.9, 0.1);
  const ovenPaint = (() => { const a = new THREE.Color(0x5fa69c), b = new THREE.Color(0x4a2f22), o = new THREE.Color();
    return (x, y, z) => { const d = inside(x, y, z); return o.copy(a).lerp(b, THREE.MathUtils.smoothstep(-d, -0.02, 0.05)); }; })();
  const oven = piece(ovenShape, [-1.45, 0, -0.95, 1.45, 2.15, 0.95], 0, { seed: 2, paint: ovenPaint, lumps: 1.1, flats: 10, detail: 44 });
  scene.add(oven);
  // Rolled rim around the mouth, and a thick lip of cream along the top.
  const rimPts = []; for (let i = 0; i <= 40; i++) { const a = Math.PI * 2 * i / 40, c = Math.cos(a), sn = Math.sin(a); const k = 6; const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / k) * 1.0, y = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / k) * 0.68; rimPts.push([x, 1.0 + y, 0]); }
  const rim = piece(sd.coil(rimPts, 0.075, 0.075), [-1.2, 0.2, -0.15, 1.2, 1.8, 0.15], 0xf3e2c4, { seed: 5, floor: null, detail: 60 });
  rim.position.z = 0.83; scene.add(rim);
  // Chimney.
  const chim = piece(sd.cylinder(0, 0.3, 0, 0.2, 0.32, 0.08), [-0.35, -0.1, -0.35, 0.35, 0.75, 0.35], 0xe58a5c, { seed: 6, floor: null });
  chim.position.set(0.7, 1.85, -0.25); scene.add(chim);
  // Little feet.
  for (const s of [-1, 1]) { const f = piece(sd.ellipsoid(0, 0.1, 0, 0.24, 0.12, 0.24), [-0.35, -0.02, -0.35, 0.35, 0.3, 0.35], 0xe58a5c, { seed: 8 + s }); f.position.set(s * 1.0, 0, 0.5); scene.add(f); }
  // Dials on the front under the mouth.
  for (const s of [-1, 1]) {
    const dial = piece(sd.cylinder(0, 0, 0, 0.13, 0.05, 0.03), [-0.2, -0.1, -0.2, 0.2, 0.1, 0.2], 0xf3e2c4, { seed: 11 + s, floor: null });
    dial.rotation.x = Math.PI / 2; dial.position.set(s * 0.55, 0.26, 0.83); scene.add(dial);
    const knob = kit.bead(0xd8574a, { gloss: 0.6 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), knob); b.position.set(s * 0.55, 0.26, 0.93); scene.add(b);
  }

  // Tray and loaves.
  const tray = piece(sd.box(0, 0, 0, 0.88, 0.035, 0.5, 0.03), [-1, -0.1, -0.62, 1, 0.1, 0.62], 0xb9b2a8, { seed: 14, floor: null, lumps: 0.5, detail: 60 });
  tray.position.set(0, 0.5, 0.2); scene.add(tray);
  const loafGeo = (w, h, d, seed) => {
    const loaf = op.blend(0.1, sd.box(0, h * 0.4, 0, w * 0.85, h * 0.4, d * 0.85, 0.1), sd.ellipsoid(0, h * 0.62, 0, w, h * 0.6, d));
    const cuts = op.union(...[-0.45, 0, 0.45].map((k) => sd.capsule([k * w * 0.9 - 0.06, h * 1.1, -d * 0.4], [k * w * 0.9 + 0.06, h * 1.1, d * 0.4], 0.035)));
    const b = [-w - 0.1, -0.05, -d - 0.1, w + 0.1, h * 1.3, d + 0.1];
    return piece(op.carve(0.03, loaf, cuts), b, 0, { seed, lumps: 1.3, paint: kit.baked({ cut: cuts, seed }), floor: null, detail: 56 });
  };
  const loaves = [];
  [[-0.62, 0.34, 0.32, 0.3, 21], [0.0, 0.36, 0.38, 0.3, 22], [0.62, 0.33, 0.31, 0.3, 23]].forEach(([x, w, h, d, sd_], i) => {
    const g = new THREE.Group(); const l = loafGeo(w, h, d, sd_); g.add(l);
    g.position.set(x, 0.53, 0.2 + (i === 1 ? 0.05 : -0.05)); g.rotation.y = (i - 1) * 0.15; scene.add(g); loaves.push(g);
  });

  // Warm light spilling from the mouth, and a soft glow on the tray.
  const lamp = new THREE.PointLight(0xffa24a, 3, 4, 2); lamp.position.set(0, 1.1, 0.4); scene.add(lamp);

  // Steam puffs.
  const puffGeo = sd.ellipsoid(0, 0, 0, 0.12, 0.1, 0.12);
  const puffs = [0, 1, 2, 3].map((i) => { const p = piece(puffGeo, [-0.2, -0.2, -0.2, 0.2, 0.2, 0.2], 0xfaf3e6, { seed: 30 + i, floor: null, dents: 1, lumps: 0.6, detail: 60 }); scene.add(p); return p; });

  // Foreground: flour sack on the left, rolling pin on the right, one bun.
  const sack = piece(op.blend(0.1, sd.ellipsoid(0, 0.4, 0, 0.45, 0.45, 0.35), sd.ellipsoid(0, 0.85, 0, 0.22, 0.18, 0.18)), [-0.7, 0, -0.55, 0.7, 1.15, 0.55], 0xe9dcc4, { seed: 40, flats: 8, detail: 50 });
  sack.position.set(-2.0, 0, 0.7); sack.rotation.y = 0.5; scene.add(sack);
  const tie = piece(sd.torus(0, 0, 0, 0.21, 0.05), [-0.35, -0.12, -0.35, 0.35, 0.12, 0.35], 0xd8574a, { seed: 41, floor: null, detail: 80 });
  tie.position.set(-2.0, 0.74, 0.7); scene.add(tie);
  const pin = piece(op.blend(0.03, sd.capsule([-0.55, 0.14, 0], [0.55, 0.14, 0], 0.14), sd.capsule([-0.8, 0.14, 0], [-0.55, 0.14, 0], 0.06), sd.capsule([0.55, 0.14, 0], [0.8, 0.14, 0], 0.06)), [-0.95, -0.02, -0.25, 0.95, 0.34, 0.25], 0xc99a62, { seed: 42, detail: 60 });
  pin.position.set(1.8, 0, 1.15); pin.rotation.y = -0.35; scene.add(pin);
  const bun = piece(sd.ellipsoid(0, 0.17, 0, 0.3, 0.2, 0.28), [-0.4, 0, -0.4, 0.4, 0.45, 0.4], 0, { seed: 43, paint: kit.baked({ seed: 4 }), detail: 56 });
  bun.position.set(1.0, 0, 1.45); scene.add(bun);

  return {
    resize: fit,
    update(t) {
      const T = 4, u = (t % T) / T;
      // each loaf puffs up on its own beat: grows through the loop, swells and settles, and ends where it began.
      loaves.forEach((g, i) => {
        const ph = u + i * 0.2, s = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
        const e = kit.ease ? s : s;
        g.scale.set(1.15 + 0.1 * e, 1.0 + 0.45 * e, 1.15 + 0.1 * e);
      });
      lamp.intensity = 3 + 0.4 * Math.sin(u * Math.PI * 4);
      puffs.forEach((p, i) => {
        const q = (u * 2 + i / puffs.length) % 1;
        p.position.set(0.7 + Math.sin(q * 6 + i) * 0.1, 2.35 + q * 0.7, -0.25);
        const sc = Math.sin(Math.min(1, q * 1.15) * Math.PI) * 1.0 + 0.05; p.scale.setScalar(sc);
      });
    },
  };
}
