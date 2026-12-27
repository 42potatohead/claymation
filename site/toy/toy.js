// The front page's hand: presses, swaps and keeps the creature from assets/scenes/creature.js.
// Everything the creature does in answer moves on twos with the rest of the set. The one exception is the first
// touch of a press, which is drawn at once: clay that answered up to a twelfth of a second late would feel dead.
import * as THREE from 'three';
import { mountStage } from '../stage/stage.js';
import { creature, settle, meta, DEFAULT, PARTS, COLORS, PRESSES } from '../scenes/creature.js';
import { frame } from '../lib/claykit.js';
import { printOnPaper } from './paper.js';
import { encode, decode, describe, sceneCode } from './recipe.js';
import { thup, plop, setSound } from './sound.js';

const $ = (s) => document.querySelector(s);
const doc = document.documentElement, table = $('#table'), canvas = $('#set'), word = $('#word');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const lists = { PARTS, COLORS, PRESSES };
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let recipe = settle(decode(location.hash.slice(1), lists) ?? DEFAULT);
const dress = () => { const [, , paper, ink] = COLORS[recipe.colors]; doc.style.setProperty('--paper', hex(paper)); doc.style.setProperty('--ink', hex(ink));
  // the small words at the top sit where the paper is darkest: push a dark ink darker, leave a light one
  doc.style.setProperty('--ink-small', hex(new THREE.Color(ink).getHSL({}).l > 0.4 ? ink : [16, 8, 0].reduce((n, b) => n | (Math.round(((ink >> b) & 255) * 0.6) << b), 0))); };
dress();

// ---- the set
await document.fonts.load('900 extra-condensed 100px Archivo').catch(() => {});
const stage = await mountStage({ scene: creature(recipe), canvas, overrides: { lens: { band: 0.42, vignette: 0.12 } } }).catch((e) => {
  window.noClay(/webgl/i.test(e.message) ? 'This browser has WebGL turned off. The films below still play.' : 'Something went wrong. Reload to try again.');
  throw e;
});
// On a phone the tools take the bottom of the screen, so the creature stands high in the picture, and further back
// when the phone is short.
const wide = stage.live.resize;
let reprint = () => {};
stage.live.resize = (a) => {
  stage.live.hand.hop = a < 1 ? 0.34 : 0.1;   // a wide page has no room above for a big hop
  reprint();                          // the drawing buffer may have changed size, even if the page has not
  if (a >= 1) return wide(a);
  const short = canvas.clientHeight < 740, tablet = canvas.clientWidth >= 700;
  return frame(stage.camera, a, { target: [0, short ? 0.36 : tablet ? 0.77 : 0.52, 0], dir: [0, 0.16, 1], width: recipe.body === 'loaf' ? 2.5 : 1.95, height: short ? 3.95 : tablet ? 3.5 : 2.75, tallFov: 30 });
};
stage.live.resize(canvas.clientWidth / canvas.clientHeight);
const live = stage.live, hand = live.hand, print = printOnPaper(stage);
if (calm.matches) hand.still = true;

// Print the word where the page has it. Read from the layout, so CSS alone decides the design.
const drawWord = () => {
  const s = getComputedStyle(word), box = table.getBoundingClientRect(), k = canvas.width / box.width, size = parseFloat(s.fontSize);
  print.ink.set(COLORS[recipe.colors][3]);
  print.draw(canvas.width, canvas.height, (c) => {
    c.font = `900 extra-condensed ${size * k}px Archivo`; if ('letterSpacing' in c) c.letterSpacing = `${-0.02 * size * k}px`; c.textBaseline = 'alphabetic';
    for (const span of word.children) {
      const r = span.getBoundingClientRect(), m = c.measureText(span.textContent);
      // where the browser puts the baseline inside a line box of this height
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      c.fillText(span.textContent, (r.left - box.left) * k, (r.top - box.top) * k + (r.height * k - (asc + desc)) / 2 + asc);
    }
  });
};
const refresh = () => { live.update(stage.clock.t, stage.clock.frame); stage.renderer.shadowMap.needsUpdate = true; stage.redraw(); };
reprint = drawWord; drawWord(); refresh();
doc.classList.add('live');

let lookedAt = 0, down = null;

// ---- acting on held poses. Each act is a function of its age in poses; it says when it is over.
let acts = [];
const act = (fn) => { if (calm.matches) { for (let i = 0; i < 40 && !fn(i); i++); refresh(); return; } acts.push({ fn, age: 0 }); };
hand.tick = () => {
  acts = acts.filter((a) => !a.fn(a.age++));
  if (hand.look && performance.now() - lookedAt > 3500) hand.look = null;
};
const over = (values, set) => (i) => { if (i >= values.length) return true; set(values[i]); return i === values.length - 1; };
const wobble = (amount = 1) => act(over([0.9, 1.07, 0.95, 1.03, 0.985, 1], (v) => { hand.squash = 1 + (v - 1) * amount; }));

const say = (text) => { $('#say').textContent = text; };
const remember = () => {
  $('#smooth').disabled = !recipe.presses.length;
  for (const b of $('#lumps').children) b.setAttribute('aria-pressed', String(b.dataset.colors === recipe.colors));
  canvas.setAttribute('aria-label', `Press the clay. ${describe(recipe)}`);
};
const store = () => history.replaceState(null, '', '#' + encode(recipe, lists));
const change = (next) => {
  if (down) { down = null; hand.lean = [0, 0]; hand.squint = 0; hand.squash = 1; }
  const was = recipe.body; recipe = settle({ ...recipe, ...next }); live.apply(recipe);
  if (was !== recipe.body) live.resize(canvas.clientWidth / canvas.clientHeight); dress(); print.ink.set(COLORS[recipe.colors][3]); remember(); store();
};
const pending = {};                  // parts chosen but still being squeezed small, so a second click moves on from them
const played = () => doc.classList.add('played');

const POP = [0.8, 0.55, 0.34, 0.3, 0.7, 1.22, 0.88, 1.08, 0.97, 1];   // the whole creature squashed flat and let go
const settleOn = (part, next) => { if (pending[part] === next) delete pending[part]; change({ [part]: next, ...(part === 'body' ? { presses: [] } : {}) }); };

function swap(part) {
  played(); plop();
  const list = PARTS[part], from = list.indexOf(pending[part] ?? recipe[part]);
  const next = list.map((_, i) => list[(from + 1 + i) % list.length]).find((v) => settle({ ...recipe, [part]: v })[part] === v);   // skip what doesn't fit this one
  pending[part] = next; hand.part = part; let done = false;
  if (part === 'body') {              // the face and the belly sit on the body, so all of it goes down and comes up together
    act(over(POP, (v) => { if (!done && v === 0.3) { done = true; settleOn(part, next); } hand.squash = v; hand.squint = v < 0.8 ? 1 : 0; }));
    return say(describe(settle({ ...recipe, body: next })));
  }
  // squeezed down to nothing much, changed while it is small, then out past its size and back
  act(over([0.72, 0.3, 0.8, 1.16, 0.94, 1.03, 1], (v) => { if (!done && v > 0.3) { done = true; settleOn(part, next); } hand.partScale = v; }));
  say(describe(settle({ ...recipe, [part]: next })));
}

function recolour(colors) { played(); plop(); change({ colors }); hand.blink = 1; act(over([1, 0], (v) => { hand.blink = v; })); wobble(0.8); say(describe(recipe)); if (calm.matches) refresh(); }

function surprise() {
  played(); plop();
  const next = { seed: 1 + Math.floor(Math.random() * 1295), presses: [] };
  for (const [k, list] of Object.entries(PARTS)) next[k] = pick(k === 'top' ? list.filter((v) => v !== 'none') : list);
  next.colors = pick(Object.keys(COLORS).filter((c) => c !== recipe.colors)); next.body = pick(PARTS.body.filter((b) => b !== recipe.body));
  // one eye on green or yellow is somebody else's character. Anyone can still choose it.
  if (next.eyes === 'one' && ['pea', 'bottle', 'mustard'].includes(next.colors)) next.eyes = pick(PARTS.eyes.filter((v) => v !== 'one'));
  let done = false;
  act(over(POP, (v) => { if (!done && v === 0.3) { done = true; change(next); thup(0.6); say(describe(recipe)); } hand.squash = v; hand.squint = v < 0.8 ? 1 : 0; }));
}

// ---- the finger
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let oldest = 0;                     // which press to give up when there is no room for another
const find = (e) => {
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(ndc, stage.camera);
  const hit = ray.intersectObject(live.root, true)[0]; if (!hit) return null;
  let o = hit.object; while (o && !o.userData.part) o = o.parent;
  return { ...hit, part: o?.userData.part };
};
const pressable = (h) => h && ['body', 'pattern', 'mouth'].includes(h.part);
const toBody = (h) => {
  const p = live.slots.body.worldToLocal(h.point.clone()), n = live.normalAt(p);
  return { p: { x: p.x, y: p.y, z: p.z }, n: { x: n.x, y: n.y, z: n.z } };
};
let due = false;
const soon = () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; refresh(); }); };

function pressAt(h, radius, id) {
  const { p, n } = toBody(h), have = recipe.presses.length, i = have < PRESSES ? have : oldest++ % PRESSES;
  const mark = { p, n, r: radius, d: 0.075 };
  live.press.set(i, p, n, mark.r, mark.d);
  const view = new THREE.Vector3(n.x, n.y, n.z);
  hand.lean = [view.x * 0.05, -view.z * 0.05]; hand.squint = h.point.y > 0.75 ? 0.75 : 0.35; hand.squash = 0.965;
  down = { i, mark, at: h.point.clone(), radius, id };
  act((age) => { if (!down || down.mark !== mark) return true; mark.d = Math.min(0.13, 0.075 + age * 0.014); live.press.depth(i, mark.d); return false; });
}
function lift() {
  if (!down) return;
  const { i, mark } = down; down = null;
  const full = mark.d, presses = [...recipe.presses]; presses[i] = mark;
  // Clay remembers: it gives back a third of the press and keeps the rest.
  mark.d = full * 0.68;
  recipe = { ...recipe, presses };
  live.recipe.presses = recipe.presses;
  act(over([0.9, 0.74, 0.8, 0.68], (v) => { if (recipe.presses[i] === mark) live.press.depth(i, full * v); }));
  const [lx, ly] = hand.lean;
  act(over([-0.8, 0.55, -0.35, 0.2, -0.08, 0], (v) => { hand.lean = [lx * v, ly * v]; }));
  act(over([0.4, 0], (v) => { hand.squint = v; })); wobble(0.7);
  remember(); store();
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button || down) return;
  const h = find(e); if (!h) return;
  played(); aim(e);
  if (pressable(h)) {
    canvas.setPointerCapture(e.pointerId); canvas.classList.add('down');
    pressAt(h, e.pointerType === 'touch' ? 0.19 : 0.165, e.pointerId); thup(); navigator.vibrate?.(9); refresh();
  } else if (h.part && h.part !== 'arms') swap(h.part); else if (h.part) swap('legs');
});
canvas.addEventListener('pointermove', (e) => {
  if (down && e.pointerId !== down.id) return;
  aim(e);
  if (!down) { if (e.pointerType === 'mouse') canvas.classList.toggle('over', Boolean(find(e))); return; }
  const h = find(e); if (!pressable(h) || h.point.distanceTo(down.at) < down.radius * 1.5) return;
  const { radius } = down; lift(); acts.length = Math.min(acts.length, 6); pressAt(h, radius, e.pointerId); thup(0.5); soon();   // walk the finger along
});
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { if (down && e.pointerId !== down.id) return; canvas.classList.remove('down'); if (down) { lift(); if (calm.matches) refresh(); } });
// From the keyboard: a thumb somewhere on the front of the body.
canvas.addEventListener('keydown', (e) => {
  if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
  e.preventDefault(); if (down) return;
  const r = canvas.getBoundingClientRect(), mid = new THREE.Vector3(0, 0.75, 0).project(stage.camera), foot = new THREE.Vector3(0, 0, 0).project(stage.camera), tall = (mid.y - foot.y) / 2 * r.height;
  for (let i = 0; i < 40; i++) {
    const h = find({ clientX: r.left + ((mid.x + 1) / 2) * r.width + (Math.random() - 0.5) * tall, clientY: r.top + ((1 - mid.y) / 2) * r.height + (Math.random() - 0.3) * tall * 0.8 });
    if (!pressable(h)) continue;
    played(); pressAt(h, 0.165, 'key'); thup(); refresh();
    const mark = down.mark; setTimeout(() => { if (down?.mark === mark) { lift(); refresh(); } }, 260);
    return;
  }
});
// A finger that starts on the creature presses it; one that starts on the paper scrolls the page.
canvas.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; if (find(t)) e.preventDefault(); }, { passive: false });

// The eyes follow, on twos like everything else, because update() only reads this when a new pose is due.
const eyesAt = new THREE.Vector3();
function aim(e) {
  const r = canvas.getBoundingClientRect();
  eyesAt.set(0, 1.15, 0.4).project(stage.camera);
  const x = ((e.clientX - r.left) / r.width) * 2 - 1 - eyesAt.x, y = 1 - ((e.clientY - r.top) / r.height) * 2 - eyesAt.y, a = r.width / r.height;
  const m = Math.max(0.35, Math.hypot(x * a, y)); hand.look = [(x * a) / m, y / m]; lookedAt = performance.now();
}
addEventListener('pointermove', (e) => { if (e.target !== canvas && scrollY < innerHeight) aim(e); }, { passive: true });

// ---- the tools
for (const [name, [c]] of Object.entries(COLORS)) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.colors = name; b.style.setProperty('--c', hex(c)); b.setAttribute('aria-label', name === 'clay' ? 'terracotta' : name);
  b.onclick = () => recolour(name); $('#lumps').append(b);
}
for (const b of document.querySelectorAll('[data-part]')) b.onclick = () => { swap(b.dataset.part); };
$('#surprise').onclick = surprise;
$('#smooth').onclick = () => {
  plop(); const from = recipe.presses; recipe = { ...recipe, presses: [] }; live.recipe.presses = recipe.presses; remember(); store();
  act(over([0.6, 0.25, 0.08, 0], (v) => { from.forEach((m, i) => { if (!recipe.presses[i] && down?.i !== i) live.press.depth(i, m.d * v); }); })); wobble(0.6); say('Smoothed. No finger marks left.');
};
const soundButton = $('#sound');
soundButton.onclick = () => { const on = soundButton.getAttribute('aria-pressed') !== 'true'; soundButton.setAttribute('aria-pressed', String(on)); soundButton.textContent = on ? 'Sound on' : 'Sound off'; setSound(on); };
addEventListener('hashchange', () => { const r = decode(location.hash.slice(1), lists); if (r) { change(r); refresh(); } });
remember();

// Don't spend battery on a set nobody can see.
let seen = true, open = false;
const run = () => (seen && !open && !calm.matches ? stage.play() : stage.pause());
new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(table);

// ---- keeping one
const shelf = $('#shelf'), note = $('#note'), shot = $('#shot'), clip = $('#clip'), filmButton = $('#saveFilm');
const SHAPE = { width: 1080, height: 1350 };
const cardWord = (c, w) => { const s = w * 0.37; c.font = `900 extra-condensed ${s}px Archivo`; c.textBaseline = 'alphabetic'; if ('letterSpacing' in c) c.letterSpacing = `${-0.02 * s}px`; c.fillText('clay', w * 0.05, s * 0.8); c.fillText('mation', w * 0.05, s * 1.5); };
// The poster and the film use the set's own framing for a tall picture, with the word above the creature.
const kept = (r) => {
  const c = creature(r);
  return { meta: { ...c.meta, lens: { ...c.meta.lens, band: 0.42, vignette: 0.12 } }, build(ctx) { const l = c.build(ctx); ctx.kit.frame(ctx.camera, ctx.aspect, { target: [0, 1.06, 0], dir: [0, 0.16, 1], width: r.body === 'loaf' ? 2.5 : 1.95, height: 2.75, tallFov: 30 }); return { update: l.update }; } };
};
const take = () => ({ r: recipe, key: encode(recipe, lists), file: `clay-${recipe.colors}-${recipe.body}` });
const job = (t) => [kept(t.r), { ...SHAPE, drawWord: cardWord, ink: COLORS[t.r.colors][3] }];
const save = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
// On a phone a film belongs in the share sheet; elsewhere it is a download.
const sharable = (blob, file) => { const f = new File([blob], file, { type: blob.type }); return matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] }) ? f : null; };
const handOver = async (blob, file) => {
  const f = sharable(blob, file);
  if (f) { try { await navigator.share({ files: [f] }); return 'Sent.'; } catch (e) { if (e.name === 'AbortError') return 'Not sent. It is still here if you want it.'; } }
  save(blob, file); return `Saved as ${file}.`;
};
const media = {}, cache = async (kind, t, make) => { if (media[kind]?.key !== t.key) media[kind] = { key: t.key, value: await make() }; return media[kind].value; };
const studioOf = () => import('./film.js');
const poster = (t) => cache('picture', t, async () => (await studioOf()).picture(...job(t)));
const show = (el, blob) => { if (el.src) URL.revokeObjectURL(el.src); el.src = URL.createObjectURL(blob); };
const tell = async (run) => { try { note.textContent = await run(); } catch (e) { note.textContent = e.message; } };
const filmWord = (t) => { const f = media.film; filmButton.textContent = f?.key === t.key && sharable(f.value.blob, `x.${f.value.ext}`) ? 'Share the film' : 'Save the film'; };
let showing = null;                   // the take on the shelf

$('#keep').onclick = async () => {
  played(); lift(); store(); const t = showing = take(); open = true; run(); clip.hidden = true; shot.hidden = false; shot.removeAttribute('src'); shot.alt = describe(recipe);
  note.textContent = 'The link opens this creature, finger marks and all.'; filmWord(t); shelf.showModal();
  await new Promise((r) => setTimeout(r, 60));
  try { const blob = await poster(t); if (showing === t) show(shot, blob); } catch (e) { note.textContent = e.message; }
};
shelf.addEventListener('close', () => { showing = null; open = false; clip.pause(); run(); });
$('#close').onclick = () => shelf.close();
shelf.onclick = (e) => { if (e.target === shelf) shelf.close(); };
filmButton.onclick = async () => {
  const t = showing, ready = media.film?.key === t.key; filmButton.disabled = true;
  const gone = () => showing !== t;   // the shelf was closed, or holds another creature: stop, and keep quiet about it
  try {
    const { blob, ext } = await cache('film', t, async () => { const [scene, opts] = job(t); return (await studioOf()).film(scene, { ...opts, onProgress(p) { if (gone()) throw new Error('stopped'); filmButton.style.setProperty('--done', `${p * 100}%`); filmButton.textContent = `Shooting ${Math.round(p * 96)} of 96`; } }); });
    if (gone()) return;
    if (!ready) { show(clip, blob); }
    clip.hidden = false; shot.hidden = true; clip.play().catch(() => {});
    // Making the film takes longer than a tap counts for, so the share sheet waits for the next one.
    note.textContent = !ready && sharable(blob, `x.${ext}`) ? 'The film is ready.' : await handOver(blob, `${t.file}.${ext}`);
  } catch (e) { if (!gone()) note.textContent = e.message; } finally { filmButton.style.setProperty('--done', '0%'); filmButton.disabled = false; filmWord(showing ?? t); }
};
$('#savePicture').onclick = () => { const t = showing; tell(async () => handOver(await poster(t), `${t.file}.png`)); };
const copy = async (text, done) => { try { await navigator.clipboard.writeText(text); return done; } catch { return `Could not copy. Here it is: ${text}`; } };
$('#copyLink').onclick = () => tell(() => copy(location.href, 'Copied. Anyone who opens it meets this creature.'));
$('#copyCode').onclick = () => tell(() => copy(sceneCode(recipe), 'Copied a scene file. Give it to your agent, or npm install claymation and render it.'));
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => { b.textContent = (await copy($(b.dataset.copy).textContent, 'Copied')).slice(0, 6); setTimeout(() => { b.textContent = 'Copy'; }, 1600); };

// The strip plays what is on screen, and nothing for people who asked for stillness.
if (!calm.matches) {
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())), { threshold: 0.4 });
  document.querySelectorAll('.strip video').forEach((v) => io.observe(v));
}
window.toy = { stage, live, get recipe() { return recipe; }, meta };
