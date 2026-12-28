// The word at the top of the README, in clay with nothing behind it. The dot of the i is alive: it runs back along the
// letters to the c, and they give under it, then comes home in a few long leaps.
//   npm run gallery -- title     writes gallery/title.webp (render.mjs --clear leaves out the paper)
export const meta = {
  size: [1280, 432], seconds: 9, light: [0xfff3e6, 2.9, [-2.6, 4.2, 3.4], 0xfffaf4, 0xc9b6b0, 1.25, 0xffffff, 0.9, 1.0], still: 0,
  set: { size: 9 }, lens: { blur: 0, vignette: 0, grain: 0 },
};

const R = 0.142, X = 0.66, GAP = 0.065;       // how fat the clay is, how tall an x is, the air between letters
const arc = (cx, cy, rx, ry, a0, a1) => Array.from({ length: 41 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 40) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const bowl = arc(0.31, X / 2, 0.31, X / 2, 0, 360);
// The middle line of each letter: its width, its strokes, and where something could stand on it.
const LETTERS = {
  c: [0.52, [arc(0.32, X / 2, 0.32, X / 2, 50, 310)], [0.3, X]],
  l: [0, [[[0, 0], [0, 1.1]]], [0, 1.1]],
  a: [0.62, [bowl, [[0.62, X], [0.62, 0]]], [0.36, X]],
  y: [0.62, [[[0, X], [0.31, 0.03]], [[0.62, X], [0.27, -0.14], [0.22, -0.235], [0.16, -0.295], [0.09, -0.325], [0, -0.335]]], [0.31, 0.5]],
  m: [0.98, [[[0, X], [0, 0]], [[0, 0.36], ...arc(0.245, 0.415, 0.245, 0.245, 180, 0), [0.49, 0]], [[0.49, 0.36], ...arc(0.735, 0.415, 0.245, 0.245, 180, 0), [0.98, 0]]], [0.49, 0.62]],
  t: [0.5, [[[0.2, 1.0], [0.2, 0.22], ...arc(0.41, 0.21, 0.21, 0.21, 180, 285)], [[0, X], [0.45, X]]], [0.2, 1.0]],
  i: [0, [[[0, 0], [0, 0.56]]], [0, 0.56]],
  o: [0.68, [arc(0.34, X / 2, 0.34, X / 2, 0, 360)], [0.34, X]],
  n: [0.54, [[[0, X], [0, 0]], [[0, 0.36], ...arc(0.27, 0.39, 0.27, 0.27, 180, 0), [0.54, 0]]], [0.27, X]],
};
const WORD = 'claymation', RED = 0xdf3b2c, ORANGE = 0xf08a24, GREEN = 0x55a63a, BLUE = 0x2f8fdc, PURPLE = 0x9a5bd0, PINK = 0xf0709c;
const COLORS = [RED, ORANGE, GREEN, BLUE, PURPLE, PINK, GREEN, BLUE, RED, ORANGE];
const TILT = [0.03, -0.035, 0.02, 0.0, -0.015, 0.03, -0.03, 0.0, 0, 0.025], RISE = [0, 0.02, -0.015, 0.01, 0, 0.02, 0, 0, -0.01, 0.01];

// The run, in poses: which letter it lands on, how many poses it is in the air on the way there and how high it goes.
const RUN = [[6, 4, 0.3], [5, 4, 0.22], [4, 4, 0.34], [3, 4, 0.5], [2, 4, 0.36], [1, 4, 0.24], [0, 4, 0.2], [2, 6, 0.62], [4, 5, 0.6], [7, 6, 0.75]];
const START = 14, STAY = 2;

export function build({ kit, scene, camera, aspect }) {
  const { sd, op, piece, eye } = kit;
  const near = (pts) => (x, y) => { let best = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], bx = pts[i][0] - ax, by = pts[i][1] - ay, h = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); best = Math.min(best, Math.hypot(x - ax - bx * h, y - ay - by * h)); } return best; };

  let x = 0;
  const letters = [...WORD].map((ch, i) => {
    const [w, strokes, top] = LETTERS[ch], lines = strokes.map((s) => near(s.map(([a, b]) => [a - w / 2, b + R])));
    const parts = lines.map((d) => (a, b, c) => Math.hypot(d(a, b), c) - R), f = parts.length > 1 ? op.blend(0.05, ...parts) : parts[0];
    const ys = strokes.flat().map((p) => p[1]), pad = R + 0.06;
    const mesh = piece(f, [-w / 2 - pad, Math.min(...ys) + R - pad, -pad, w / 2 + pad, Math.max(...ys) + R + pad, pad], COLORS[i], { seed: 11 + i, lumps: 1, dents: 3, detail: 46, floor: null, material: { hand: 1, boil: 0 } });
    mesh.position.set(x + R + w / 2, RISE[i], 0); mesh.rotation.z = TILT[i]; x += w + 2 * R + GAP; scene.add(mesh);
    return { mesh, top: [top[0] - w / 2, top[1] + 2 * R] };
  });
  const wide = x - GAP;
  kit.frame(camera, aspect, { target: [wide / 2, 0.78, 0], dir: [0, 0.1, 1], width: wide + 0.24, height: 2.4, fov: 14 });

  // The dot. It pivots at its foot, so it squashes onto whatever it stands on.
  const B = 0.235, dot = piece(sd.ellipsoid(0, B, 0, B, B, B), [-0.3, -0.05, -0.3, 0.3, 0.53, 0.3], 0xf7c52b, { seed: 5, lumps: 0.7, dents: 1, detail: 60, floor: null, material: { hand: 1, boil: 0 } });
  const eyes = [-1, 1].map((s) => { const e = eye(0.097, { pupilSize: 0.56 }); e.position.set(s * 0.097, B + 0.05, B * 0.84); dot.add(e); return e; });
  scene.add(dot);

  // Where the top of a letter is when the letter is pressed to s of its height.
  const topOf = (i, s) => { const { mesh, top } = letters[i], c = Math.cos(mesh.rotation.z), n = Math.sin(mesh.rotation.z), u = top[0] / Math.sqrt(s), v = top[1] * s; return [mesh.position.x + u * c - v * n, mesh.position.y + u * n + v * c - 0.035]; };
  const legs = []; { let f = START, from = 7; for (const [to, air, high] of RUN) { legs.push({ from, to, go: f, land: f + air, air, high }); f += air + STAY; from = to; } }
  const GIVE = [0.8, 0.88, 1.09, 0.96, 1.02];     // a letter after something lands on it, pose by pose
  const END = legs.at(-1).land, REST = [0.74, 0.9, 1.1, 0.95, 1.02];

  return {
    update(t) {
      const f = Math.round(t * 12), hit = letters.map(() => 1);
      for (const l of legs) { const q = f - l.land; if (q >= 0 && q < GIVE.length) hit[l.to] = GIVE[q]; }
      if (f === START - 2) hit[7] = 0.95; if (f === START - 1) hit[7] = 0.88; if (f === START) hit[7] = 1.06;
      letters.forEach((l, i) => kit.squash(l.mesh, hit[i]));

      let at = topOf(7, hit[7]), s = 1, turn = 0, lean = 0, look = [0, 0], shut = 1;
      const leg = legs.find((l) => f >= l.go && f < l.land), stood = legs.findLast((l) => f >= l.land);
      if (leg) {                                   // in the air, stretched on the way up and down
        const q = (f - leg.go + 0.6) / (leg.air + 0.2), a = topOf(leg.from, 1), b = topOf(leg.to, 1), way = Math.sign(b[0] - a[0]), lift = Math.max(a[1], b[1]) + leg.high;
        const up = lift - a[1], down = lift - b[1], peak = Math.sqrt(up) / (Math.sqrt(up) + Math.sqrt(down));
        at = [a[0] + (b[0] - a[0]) * q, q < peak ? lift - up * (1 - q / peak) ** 2 : lift - down * ((q - peak) / (1 - peak)) ** 2];
        s = 1 + 0.16 * Math.abs(q - peak) / Math.max(peak, 1 - peak); turn = way * 0.62; lean = -way * 0.16; look = [way * 0.3, q > peak ? -0.35 : 0.15];
      } else if (stood && f < END) {               // on a letter, pressed flat, then gathering for the next hop
        const next = legs[legs.indexOf(stood) + 1], way = Math.sign(next.to - next.from);
        at = topOf(stood.to, hit[stood.to]); s = f === stood.land ? 0.7 : 0.84; turn = way * 0.5; look = [way * 0.3, 0];
      } else if (f >= END) {                       // home
        s = REST[f - END] ?? 1; if (f - END < 2) shut = 0.12;
        if (f - END > 8 && f - END < 17) { turn = 0.38; look = [0.35, -0.1]; } if (f - END === 17) shut = 0.12;
      } else {                                     // a look about, a blink, and off
        if (f === 3) shut = 0.12; if (f > 5) { turn = -0.42; look = [-0.4, 0]; } if (f === START - 2) s = 0.86; if (f === START - 1) s = 0.72;
      }
      dot.position.set(at[0], at[1], 0.02); dot.rotation.set(0, turn, lean); kit.squash(dot, s);
      for (const e of eyes) { e.scale.y = shut; e.rotation.set(-look[1], look[0], 0); }
    },
  };
}
