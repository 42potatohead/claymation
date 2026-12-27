// The front page: draw a line on the paper and it swells into clay. A finger that starts on paper draws; one that
// starts on clay presses it, and if it is dragged off the edge it pulls a limb out.
// What the creatures do moves on twos. What the hand does (the crayon line, a press) shows at once.
import * as THREE from 'three';
import { mountStage } from '../stage/stage.js';
import * as kit from '../lib/index.js';
import { COLORS, SET, view, perform, fall, drawing } from '../scenes/doodle.js';
import { encode, decode, simplify, sceneCode } from './recipe.js';
import { SKETCHES } from './sketches.js';
import { thup, plop, squeak, setSound } from './sound.js';

const $ = (s) => document.querySelector(s), doc = document.documentElement;
const table = $('#table'), canvas = $('#set'), ink = $('#ink'), pen = ink.getContext('2d'), lumps = $('#lumps');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const css = (c) => '#' + COLORS[c].toString(16).padStart(6, '0');
const { hypot, max, min, round } = Math;
const MOST = 5, MOST_OPS = 30;

// ---- the set: paper, a lamp and a row of clay to dip a finger in
let tall = 3.3;                                     // how much of the table is in view; grows when it fills up
let live = null, color = 'tomato', chosen = false;
const beings = [], moves = [];
const set = {
  meta: { seconds: 0, loop: false, still: 0, ...SET },
  build(ctx) {
    const { scene, camera, aspect } = ctx; view(kit, camera, aspect, tall);
    const palette = Object.keys(COLORS).map((name, i) => {
      const f = kit.handmade((x, y, z) => hypot(x, (y - 0.1) * 1.35, z) - 0.12, { seed: i + 2, size: 0.16, amount: 0.02 });
      const m = new THREE.Mesh(kit.sculpt(f, [-0.17, 0, -0.17, 0.17, 0.24, 0.17], { detail: 70 }), kit.clay(COLORS[name], { hand: 1, scale: 7, vertexColors: true, boil: 0, shine: 0.45, grip: 0.3, offset: i * 3.1 }));
      m.rotation.y = i * 2.1; m.castShadow = m.receiveShadow = true; scene.add(m); return { name, m };
    });
    live = { ctx, palette, update() { for (const m of [...moves]) if (m.next().done) moves.splice(moves.indexOf(m), 1); for (const b of [...beings]) { b.script && b.script.next().done && (b.script = null); if (!b.gone) b.life.step(); } layPalette(); }, resize(a) { view(kit, camera, a, tall); size(); layPalette(); } };
    return live;
  },
};
const stage = await mountStage({ scene: set, canvas }).catch((e) => {
  window.noClay(/webgl/i.test(e.message) ? 'This browser has WebGL turned off. The films below still play.' : 'Something went wrong. Reload to try again.');
  throw e;
});
const refresh = () => { stage.renderer.shadowMap.needsUpdate = true; stage.redraw(); };

// ---- between the screen and the paper, which stands at z = 0
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), SHEET = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), TABLE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3 = new THREE.Vector3();
const aim = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, stage.camera); };
const onSheet = (e) => { aim(e); const p = ray.ray.intersectPlane(SHEET, v3); return [p.x, p.y]; };
const toScreen = (x, y) => { v3.set(x, y, 0).project(stage.camera); return [(v3.x + 1) / 2 * canvas.clientWidth, (1 - v3.y) / 2 * canvas.clientHeight]; };
const unit = () => { const a = toScreen(0, 0), b = toScreen(0, 1); return a[1] - b[1]; };           // pixels in one world unit

// The clay sits where the page puts its buttons, so the layout is CSS and the clay is clay.
function layPalette() {
  const r = canvas.getBoundingClientRect();
  live.palette.forEach(({ name, m }, i) => {
    const b = lumps.children[i]; if (!b) return; const q = b.getBoundingClientRect(), on = name === color;
    aim({ clientX: q.left + q.width / 2, clientY: q.top + q.height * 0.72 }); const p = ray.ray.intersectPlane(TABLE, v3); if (!p) return;
    const k = (q.width / r.height) * 1.02 * p.distanceTo(stage.camera.position) * 2 * Math.tan(stage.camera.fov * Math.PI / 360) / 0.3;
    m.position.copy(p); m.scale.set(k * (on ? 1.16 : 1), k * (on ? 0.62 : 1), k * (on ? 1.16 : 1));
  });
}

// ---- the crayon. The line in progress is drawn on a sheet of its own over the clay, so it keeps up with the hand.
let grains = {};
function size() { const k = min(devicePixelRatio || 1, 2); ink.width = canvas.clientWidth * k; ink.height = canvas.clientHeight * k; pen.setTransform(k, 0, 0, k, 0, 0); grains = {}; }
function grain(name) {
  if (grains[name]) return grains[name];
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), im = g.createImageData(160, 160), n = COLORS[name];
  for (let i = 0; i < im.data.length; i += 4) { im.data[i] = n >> 16; im.data[i + 1] = (n >> 8) & 255; im.data[i + 2] = n & 255; im.data[i + 3] = Math.random() < 0.16 ? 90 : 215 + Math.random() * 40; }
  g.putImageData(im, 0, 0); return (grains[name] = pen.createPattern(c, 'repeat'));
}
function crayonLine(points, name, upTo = points.length) {
  pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight); if (points.length < 2) return;
  pen.strokeStyle = grain(name); pen.lineWidth = unit() * 0.075; pen.lineCap = pen.lineJoin = 'round'; pen.beginPath();
  points.slice(0, upTo).forEach(([x, y], i, a) => { const [sx, sy] = toScreen(x, y); if (!i) return pen.moveTo(sx, sy); const [nx, ny] = i < a.length - 1 ? toScreen(...a[i + 1]) : [sx, sy]; pen.quadraticCurveTo(sx, sy, (sx + nx) / 2, (sy + ny) / 2); });
  pen.stroke();
}
const wipe = () => { $('#sketch')?.remove(); pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight); };

// ---- creatures
const local = (b, [x, y]) => [x - b.d.origin[0] - b.life.at[0], y - b.life.at[1] + b.d.foot];
function* until(b) { while (b.life.busy) yield; }
function* arrive(b, from) {
  b.life.at[1] = from; b.life.play('born'); yield; wipe(); yield* until(b);
  if (from > 0.02) { b.life.freeze({ squash: 1.08, sway: 0.6, look: [0, -0.6], mouth: 'oh' }); for (const y of fall(from)) { b.life.at[1] = y; yield; } b.life.hold = null; }
  thup(0.8); b.life.play('drop'); yield* until(b); if (beings.length > 1) b.life.play('look', { mirror: b.d.origin[0] > 0 }); else b.life.play('wave');
}
function* settle(b, piece, from) {               // new clay stuck on: it swells, and new legs push the body up
  for (const k of [0.15, 0.7, 1.35, 0.92, 1]) { if (piece) piece.pop = k; b.life.at[1] = from * max(0, 1 - k); yield; if (k === 0.15) wipe(); }
  b.life.at[1] = 0; b.life.hold = null; b.life.play('giggle'); yield* until(b);
}
function birth(ops, { seed = 1 + Math.floor(Math.random() * 250), quick = false } = {}) {
  if (beings.length >= MOST) leave(beings[0]);
  const d = kit.doodle([], { seed }), b = { d, seed, ops: [], life: kit.alive(d, { seed, calm: calm.matches }) };
  for (const o of ops) { perform(d, o); b.ops.push(o); }
  const low = max(0, min(...ops[0].stroke.map((p) => p[1])) + d.foot);
  stage.scene.add(d.group); beings.push(b);
  if (quick || calm.matches) { b.life.at[1] = 0; wipe(); d.pose(); } else b.script = arrive(b, low);
  return b;
}
function leave(b) { b.gone = true; b.d.dispose(); beings.splice(beings.indexOf(b), 1); }

// Whose is this line? A creature's, if it was drawn on it or runs from it; a big new shape is somebody new, even if it
// was drawn right across a creature. A line that almost reaches one is joined up to it. Returns [creature, points].
const solidAt = (b, p) => { const [x, y] = local(b, p); return b.d.pieces.some((q) => (q.surface ? q.surface(x, y) > 0 : q.path?.some((c) => hypot(c[0] - x, c[1] - y) < q.r * 1.6))) || b.d.pulls.some((q) => q.path.some((c) => hypot(c[0] - x, c[1] - y) < q.r)); };
const spanOf = (points) => { const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]); return [min(...xs), min(...ys), max(...xs), max(...ys)]; };
function ownerOf(points) {
  let best = null, most = 0; const [x0, y0, x1, y1] = spanOf(points), size = max(x1 - x0, y1 - y0), shape = kit.isClosed(points);
  for (const b of beings) {
    const on = points.filter((p) => solidAt(b, p)).length / points.length, big = size > 0.5 * max(b.d.width, b.d.height); if (shape && big && on < 0.9) continue;
    let joined = points, touch = on > 0;
    if (!touch) for (const end of [0, points.length - 1]) for (const reach of [0.06, 0.12, 0.19]) for (let k = 0; k < 12 && !touch; k++) {
      const p = [points[end][0] + reach * Math.cos(k * 0.5236), points[end][1] + reach * Math.sin(k * 0.5236)];
      if (solidAt(b, p)) { touch = true; joined = end ? [...points, p] : [p, ...points]; }
    }
    if (touch && on + 0.01 > most) { most = on + 0.01; best = [b, joined]; }
  }
  return best;
}

// Nobody stands inside anybody else: whoever is in the way of a new shape hops along, and the camera steps back if the
// table has filled up.
const extent = (b) => [b.d.origin[0] + b.d.left, b.d.origin[0] + b.d.right];
function* shuffle(b, dx) {
  const from = b.d.origin[0], stroke = b.ops[0].stroke; b.ops[0] = { ...b.ops[0], stroke: stroke.map(([x, y]) => [x + dx, y]) };
  const n = calm.matches ? 1 : min(8, 3 + round(Math.abs(dx) * 4)); for (let i = 1; i <= n; i++) { b.d.origin[0] = from + dx * i / n; b.life.at[1] = i < n ? 0.12 * Math.abs(Math.sin(i / n * Math.PI * 2)) : 0; yield; }
}
function makeRoom(who, [x0, x1]) {
  const gap = 0.12, mid = (x0 + x1) / 2, rest = beings.filter((b) => b !== who).map((b) => ({ b, e: extent(b) })); let lo = x0, hi = x1;
  const left = rest.filter(({ e }) => (e[0] + e[1]) / 2 <= mid).sort((p, q) => q.e[1] - p.e[1]), right = rest.filter(({ e }) => (e[0] + e[1]) / 2 > mid).sort((p, q) => p.e[0] - q.e[0]);
  for (const { b, e } of left) { const dx = min(0, lo - gap - e[1]); if (dx) moves.push(shuffle(b, dx)); lo = e[0] + dx; }
  for (const { b, e } of right) { const dx = max(0, hi + gap - e[0]); if (dx) moves.push(shuffle(b, dx)); hi = e[1] + dx; }
  stepBack(max(-lo, hi) + 0.15);
}
const half = () => { const box = canvas.getBoundingClientRect(); return -onSheet({ clientX: box.left, clientY: box.top + box.height / 2 })[0]; };
function* dolly(to) { const from = tall, n = calm.matches ? 1 : 6; for (let i = 1; i <= n; i++) { tall = from + (to - from) * (1 - (1 - i / n) ** 2); view(kit, stage.camera, canvas.clientWidth / canvas.clientHeight, tall); yield; } }
function stepBack(need) { const to = min(7, max(3.3, tall * need / half())); if (to > tall + 0.05 || (to === 3.3 && tall > 3.3)) moves.push(dolly(to)); }

let history = [];                                   // for Undo: { b, made } newest last
const fit = () => stepBack(max(...beings.map((b) => max(...extent(b).map(Math.abs)))) + 0.15);
function did(b, op) { b.ops.push(op); history.push({ b }); fit(); store(); }
function drawn(raw) {
  const own = ownerOf(simplify(raw)), b = own?.[0], points = own?.[1] ?? simplify(raw);
  if (b && b.ops.length < MOST_OPS) {
    const op = { stroke: simplify(points.map((p) => local(b, p))), color }, foot = b.d.foot, piece = perform(b.d, op);
    piece.pop = 0.05; did(b, op); b.life.freeze({ look: [0, -0.4], sway: 0 }); b.script = settle(b, piece, b.d.foot - foot); plop(); return;
  }
  const made = birth([{ stroke: points, color }]); makeRoom(made, extent(made)); history.push({ b: made, made: true }); plop(); store();
  if (!chosen) { const names = Object.keys(COLORS); choose(names[(names.indexOf(color) + 1 + Math.floor(Math.random() * 5)) % 6], true); }
}
function undo() {
  const last = history.pop(); if (!last || !beings.includes(last.b)) return last && undo();
  plop(); if (last.made) leave(last.b); else { last.b.d.undo(); last.b.ops.pop(); last.b.script = settle(last.b, null, 0); }
  store(); refresh();
}

// ---- the hand
const EYES = new THREE.Vector3();
let hand = null, pointer = null, seenPointer = 0;
const things = () => beings.flatMap((b) => [...b.d.pieces.map((p) => p.mesh), ...b.d.eyes.map((e) => e.group)]);
function touched(e) {
  aim(e); const hit = ray.intersectObjects(things(), true)[0]; if (!hit) return null;
  const b = beings.find((q) => { let o = hit.object; while (o) { if (o === q.d.group) return true; o = o.parent; } return false; });
  return { ...hit, b, piece: hit.object.userData.piece };
}
// The same spot on the clay at rest, before it was bent into this pose: marks belong to the clay, not to the pose.
function atRest({ face, piece, point, object }) {
  const g = object.geometry.attributes, w = new THREE.Vector3(), at = object.worldToLocal(point.clone()), P = [face.a, face.b, face.c].map((i) => new THREE.Vector3().fromBufferAttribute(g.position, i));
  THREE.Triangle.getBarycoord(at, ...P, w); const mix = (arr) => [0, 1, 2].map((k) => arr[face.a * 3 + k] * w.x + arr[face.b * 3 + k] * w.y + arr[face.c * 3 + k] * w.z);
  const n = mix(piece.baseN), l = hypot(...n) || 1; return { p: mix(piece.base).map((v) => +v.toFixed(3)), n: n.map((v) => +(v / l).toFixed(3)) };
}
function poke(e, h) {
  const { b } = h, size = max(b.d.width, b.d.height), r = min(0.17, 0.07 + size * 0.07);
  const mark = { r, depth: r * 0.32, path: [atRest(h)] }; b.script = null; b.life.at[1] = 0;
  const [dx, dy] = [h.point.x - b.d.group.position.x, h.point.y / (b.d.height || 1)];
  b.life.freeze({ squash: 0.965, bend: -Math.sign(dx || 1) * 0.05 * min(1, dy + 0.3), shut: dy > 0.5 ? 0.5 : 0.2, mouth: 'oh', sway: 0 });
  b.d.mark(mark); hand = { kind: 'press', b, mark, id: e.pointerId, age: 0, foot: b.d.foot }; thup(); navigator.vibrate?.(9); b.life.step(); refresh();
}
function press(e, moves) {
  const { b, mark } = hand; let out = null;
  for (const m of moves) {
    const h = touched(m); if (!h?.piece || h.b !== b) { out = m; break; }
    const spot = atRest(h), last = mark.path.at(-1).p; if (hypot(...spot.p.map((v, k) => v - last[k])) > mark.r * 0.4 && mark.path.length < 60) { mark.path.push(spot); hand.dirty = true; }
  }
  if (!out) return;
  // off the edge: this was never a dent, it is a handful of clay being pulled
  b.d.undo(); const a = mark.path[0].p, z = mark.path.at(-1).p;
  Object.assign(hand, { kind: 'pull', path: mark.path.length > 1 && hypot(a[0] - z[0], a[1] - z[1]) > 0.12 ? [[(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], [z[0], z[1]]] : [[a[0] * 0.8, a[1]], [a[0], a[1]]] });
  squeak(); pull(moves.slice(moves.indexOf(out)));
}
function pull(moves) {
  const { b, path } = hand, most = max(b.d.width, b.d.height, 0.6) * 1.8;
  for (const m of moves) { const [px, py] = onSheet(m), p = [px - b.d.origin[0] - b.life.at[0], py - b.life.at[1] + hand.foot], l = path.at(-1);   // from where it stood: a growing leg lifts it
    if (hypot(p[0] - l[0], p[1] - l[1]) > 0.045 && (hand.length ?? 0) < most) { hand.length = (hand.length ?? 0) + hypot(p[0] - l[0], p[1] - l[1]); path.push(p); hand.dirty = true; } }
  const [x] = path.at(-1); b.life.hold = { squash: 1 + min(0.1, (hand.length ?? 0) * 0.05), bend: Math.sign(x) * min(0.14, (hand.length ?? 0) * 0.09), look: [Math.sign(x) * 0.9, 0.2], mouth: 'oh', shut: 0, sway: 0 };
}
// Once per pose while a hand is on the clay: work the clay itself, which costs too much to do for every move.
const work = () => {
  if (!hand || hand.kind === 'draw') return;
  const { b, mark } = hand;
  if (hand.kind === 'press') { hand.age++; const d = mark.r * min(0.62, 0.32 + hand.age * 0.045); if (d !== mark.depth || hand.dirty) { mark.depth = d; b.d.remark(); } }
  else if (hand.dirty) b.d.pull(simplify(hand.path, 0.012));
  hand.dirty = false;
};
const step = live.update; live.update = (...a) => { work(); look(); step(...a); };

const eventsOf = (e) => { const list = e.getCoalescedEvents?.() ?? []; return list.length ? list : [e]; };
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || hand) return;
  canvas.setPointerCapture(e.pointerId); pointer = e; seenPointer = performance.now(); begin();
  const h = touched(e);
  if (h && !h.piece) { h.b.life.play('huff'); squeak(); return; }                 // an eye
  if (h && h.b.ops.length < MOST_OPS) return poke(e, h);
  for (const b of beings) if (!b.script) b.life.freeze({ sway: 0, squash: 1 });
  hand = { kind: 'draw', id: e.pointerId, points: [onSheet(e)] };
});
canvas.addEventListener('pointermove', (e) => {
  pointer = e; seenPointer = performance.now();
  if (!hand || e.pointerId !== hand.id) { if (e.pointerType === 'mouse') canvas.classList.toggle('over', Boolean(touched(e))); return; }
  if (e.pointerType === 'mouse' && !e.buttons) return let_go(e);              // the button came up somewhere we could not see
  const moves = eventsOf(e);
  if (hand.kind === 'press') return press(e, moves);
  if (hand.kind === 'pull') return pull(moves);
  for (const m of moves) { const p = onSheet(m), l = hand.points.at(-1); if (hypot(p[0] - l[0], p[1] - l[1]) > 0.012) hand.points.push([p[0], max(-0.35, p[1])]); }
  crayonLine(hand.points, color);
});
function let_go(e) {
  if (!hand || e.pointerId !== hand.id) return;
  const h = hand; hand = null; const free = () => { for (const b of beings) if (!b.script) b.life.hold = null; };
  if (h.kind === 'draw') {
    const l = h.points.reduce((s, p, i) => s + (i ? hypot(p[0] - h.points[i - 1][0], p[1] - h.points[i - 1][1]) : 0), 0);
    free(); if (l > 0.16 && h.points.length > 3) return drawn(h.points);
    wipe(); for (const b of beings) if (!b.script) b.life.play('amazed'); return;
  }
  const { b } = h; b.life.hold = null;
  if (h.kind === 'press') { h.mark.depth *= 0.86; b.d.remark(); did(b, { mark: h.mark }); b.life.play(h.age > 14 || h.mark.path.length > 8 ? 'huff' : 'giggle'); }
  else { const path = simplify(h.path, 0.012), foot = b.d.foot; if (path.length > 1) { b.d.pull(path, true); did(b, { limb: path }); } b.script = settle(b, null, b.d.foot - foot); plop(); }
  if (calm.matches) refresh();
}
canvas.addEventListener('pointerup', let_go); canvas.addEventListener('pointercancel', let_go); canvas.addEventListener('lostpointercapture', let_go);

function look() {
  const watch = pointer && performance.now() - seenPointer < 2600, p = watch ? onSheet(pointer) : null;
  for (const b of beings) { if (!p) { b.life.look = null; continue; } EYES.copy(b.d.eyes[0]?.group.position ?? EYES).add(b.d.group.position); const x = p[0] - EYES.x, y = p[1] - EYES.y, m = max(0.5, hypot(x, y)); b.life.look = [x / m, y / m]; if (b.life.hold && hand?.kind === 'draw') b.life.hold.look = b.life.look; }
}

// ---- the tools
const say = (t) => { $('#say').textContent = t; };
function choose(name, quietly) { color = name; if (!quietly) { chosen = true; plop(); say(`${name} clay`); } for (const b of lumps.children) b.setAttribute('aria-checked', String(b.dataset.color === name)); doc.style.setProperty('--now', css(name)); layPalette(); refresh(); }
for (const name of Object.keys(COLORS)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.color = name; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', name); b.onclick = () => { begin(); choose(name); }; lumps.append(b); }
lumps.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const all = [...lumps.children], b = all[(all.findIndex((q) => q.dataset.color === color) + d + all.length) % all.length]; b.focus(); b.click(); });
$('#undo').onclick = undo;
$('#clear').onclick = () => { for (const b of [...beings]) leave(b); history = []; store(); plop(); if (tall > 3.3) moves.push(dolly(3.3)); refresh(); };
addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey && !e.target.closest('input, dialog')) { e.preventDefault(); undo(); } });
const soundButton = $('#sound'); soundButton.onclick = () => { const on = soundButton.getAttribute('aria-pressed') !== 'true'; soundButton.setAttribute('aria-pressed', String(on)); setSound(on); };

const recipe = () => beings.map(({ seed, ops }) => ({ seed, ops }));
const store = () => { const who = recipe(); history.length = min(history.length, 200); window.history.replaceState(null, '', who.length ? '#' + encode(who) : location.pathname + location.search); $('#keep').disabled = !who.length; $('#clear').disabled = !who.length; $('#undo').disabled = !history.length; tell(); };
const HINTS = ['Your turn. Draw anything.', 'Pull its head. Poke its tummy.', 'Give it legs, or draw it a friend.', ''];
const tell = () => { const mine = history.length; $('#hint').textContent = doc.classList.contains('begun') || mine ? HINTS[min(mine, 3)] : HINTS[0]; };
let begun = false; function begin() { if (begun) return; begun = true; doc.classList.add('begun'); }

// for scripts/draw-reel.mjs and the console
window.draw = { stage, beings, kit, birth, drawn, recipe, where: (b, [x, y]) => toScreen(x + b.d.origin[0], y - b.d.foot), get hand() { return hand; } };

// ---- a drawing that makes itself, line by line: the first thing on the page, and "Draw one for me"
let next = Math.floor(Math.random() * SKETCHES.length), drawingOne = false;
const lineOf = (line, x, h) => new THREE.CatmullRomCurve3(line.map(([a, b]) => new THREE.Vector3(x + (a - 50) / 100 * h, (97 - b) / 100 * h, 0)), false, 'centripetal').getPoints(line.length * 5).map((p) => [p.x, p.y]);
function room(w) {                                    // a gap that is wide enough, or the emptier end of the row
  const at = beings.map(extent).sort((a, b) => a[0] - b[0]), h = half(); if (!at.length) return 0;
  const lo = at[0][0], hi = at.at(-1)[1], gap = at.findIndex((e, i) => i && e[0] - at[i - 1][1] > w + 0.24); if (gap > 0) return (at[gap - 1][1] + at[gap][0]) / 2;
  const left = lo + h, right = h - hi; return left >= right ? max(lo - w / 2 - 0.15, min(lo - w / 2 - 0.15, -h + left / 2)) : min(hi + w / 2 + 0.15, max(hi + w / 2 + 0.15, h - right / 2));
}
$('#one').onclick = async () => {
  if (drawingOne) return; begin(); drawingOne = true;
  const { name, lines } = SKETCHES[next++ % SKETCHES.length], names = Object.keys(COLORS), h = 1.35, x = room(h); say(`Drawing ${name}`); if (Math.abs(x) + h / 2 + 0.1 > half()) { stepBack(Math.abs(x) + h / 2 + 0.1); await new Promise((q) => setTimeout(q, calm.matches ? 50 : 620)); }
  const worn = beings.map((b) => b.ops[0].color); if (!chosen || worn.includes(color)) color = names.slice(0, 6).find((n) => !worn.includes(n)) ?? color;
  for (const [i, line] of lines.entries()) {
    const p = lineOf(line, x, h), c = i ? names[(names.indexOf(color) + (i > 1 && lines.length > 3 ? 2 : 1)) % 6] : color; color = c;
    if (!calm.matches) for (let k = 3; k <= p.length; k += 5) { crayonLine(p, c, k); await new Promise((r) => setTimeout(r, 28)); }
    drawn(p); await new Promise((r) => setTimeout(r, i ? 260 : calm.matches ? 0 : 1100));
  }
  drawingOne = false;
};
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => { const el = $(b.dataset.copy); try { await navigator.clipboard.writeText(el.textContent); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren(el); b.textContent = 'Selected'; } setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
const films = new IntersectionObserver((list) => { for (const { target: v, isIntersecting } of list) { if (isIntersecting && !calm.matches) v.play().catch(() => {}); else v.pause(); } }, { threshold: 0.4 });
for (const v of document.querySelectorAll('.films video')) films.observe(v);

// The cat in the page's own HTML is already being drawn in crayon while this file loads. Here it turns to clay.
const cat = () => { const x = canvas.clientWidth > canvas.clientHeight ? 0.75 : 0, path = $('#sketch path'), l = path.getTotalLength(); return Array.from({ length: 140 }, (_, i) => path.getPointAtLength(l * i / 139)).map((p) => [x + (p.x - 50) / 100 * 1.62, (97 - p.y) / 100 * 1.62]); };
size(); choose(color, true);
const shared = decode(location.hash.slice(1));
if (shared) { shared.forEach((w) => birth(w.ops, { seed: w.seed, quick: true })); fit(); begin(); store(); for (const b of beings) b.life.play('wave'); }
else Promise.race([$('#sketch path').getAnimations?.()[0]?.finished, new Promise((r) => setTimeout(r, 1600))]).then(() => { if (!beings.length && $('#sketch')) { birth([{ stroke: simplify(cat(), 0.004), color: 'tomato' }], { seed: 46 }); $('#keep').disabled = false; if (!chosen) choose('sky', true); } });
layPalette(); doc.classList.add('live'); tell(); if (calm.matches) { for (const b of beings) b.life.step(); refresh(); }
addEventListener('hashchange', () => { const w = decode(location.hash.slice(1)); if (w) { [...beings].forEach(leave); w.forEach((q) => birth(q.ops, { seed: q.seed, quick: true })); refresh(); } });

let seen = true, open = false;
const run = () => (seen && !open ? stage.play() : stage.pause());
new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(table); run();
import('./keep.js').then((m) => m.keep({ recipe, encode, sceneCode, drawing, kit, setOpen(v) { open = v; run(); } }));
