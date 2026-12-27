// Taking it home: a film, a picture, a link or the code. The file arrives after the page can be drawn on.
import { pageCode } from './recipe.js';
import { GIFT } from './gift.js';

const $ = (s) => document.querySelector(s);
const SHAPE = { width: 1080, height: 1080, label: 'Your clay creatures' };
// Where they can perform: sets that already exist, with the drawing in the star's place, or the paper they were drawn on.
const PLACES = {
  pond: () => import('../scenes/lily-pond.js'), hill: () => import('../scenes/balloon-hill.js'), hello: () => import('../scenes/clay-letters.js'), paper: null,
};

const SETS = { pond: 'lily-pond', hill: 'balloon-hill', hello: 'clay-letters' };
const SCENES = { pond: 'on a lily pad in the rain', hill: 'on a floating island with a cottage and a balloon', hello: 'on a craft table in front of big clay letters', paper: 'on a sheet of paper on a desk, next to the crayons' };

// The film's own framing: everyone centred on the sheet, as large as they fit.
export function posed(who, kit) {
  const all = who.map(({ seed, ops }) => { const d = kit.doodle([], { seed, eyes: false }); ops.forEach((o) => (o.stroke ? d.add({ points: o.stroke, local: d.pieces.length > 0 }) : o.limb && d.pull(o.limb, true))); const [ox, oy] = d.origin, box = { left: ox + d.left, right: ox + d.right, top: Math.max(0, oy + d.foot) + d.height }; d.dispose(); return box; });
  const left = Math.min(...all.map((b) => b.left)), right = Math.max(...all.map((b) => b.right)), top = Math.max(...all.map((b) => b.top)), mid = (left + right) / 2 + top * 0.1;
  return { who: who.map((w) => ({ ...w, ops: w.ops.map((o, i) => (i ? o : { ...o, stroke: o.stroke.map(([x, y]) => [x - mid, y]) })) })), tall: Math.max(1, top * 1.4, (right - left + top * 0.3) * 1.2), middle: top * 0.6 };
}

export function keep({ finish, recipe, encode, sceneCode, drawing, starring, kit, given, still, setOpen }) {
  const shelf = $('#shelf'), note = $('#note'), screen = $('#screen'), filmButton = $('#saveFilm'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const save = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  const sharable = (blob, file) => { const f = new File([blob], file, { type: blob.type }); return matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] }) ? f : null; };
  const handOver = async (blob, file) => {
    const f = sharable(blob, file);
    if (f) { try { await navigator.share({ files: [f] }); return tr('sent', 'Sent.'); } catch (e) { if (e.name === 'AbortError') return 'Not sent. It is still here if you want it.'; } }
    save(blob, file); return tr('saved', `Saved as ${file}.`);
  };
  const isGift = () => document.documentElement.classList.contains('gift'), tr = (key, english) => (isGift() && GIFT[navigator.language.slice(0, 2)]?.[key]) || english;
  const say = (t, star) => { note.textContent = t; if (star && !isGift()) { const a = document.createElement('a'); a.href = 'https://github.com/fournarin/claymation'; a.textContent = 'a star on GitHub'; note.append(' If it made you smile, ', a, ' helps others find it.'); } };
  const copy = async (text, done) => { try { await navigator.clipboard.writeText(text); return done; } catch { return `Could not copy. Here it is: ${text}`; } };
  // A fault in the code is no message for the person who drew: most likely a file did not arrive.
  const sorry = (e) => { if (!/^(Type|Syntax|Reference)Error$/.test(e.name)) return e.message; console.error(e); return tr('again', 'That did not work. Reload the page: your drawing will still be here.'); };
  const films = {};                                                         // the films shot of this drawing, by place
  let who = [], place = 'pond', asked = false, set = null, turn = 0, busy = false, lost = 0;
  const word = () => { const f = films[place]; filmButton.textContent = f && sharable(f.blob, `x.${f.ext}`) ? tr('send', 'Send the film') : tr('film', 'Save the film'); $('#savePicture').textContent = tr('picture', 'Save a picture'); $('#copyLink').textContent = tr('link', 'Copy the link'); };
  const strike = () => { set?.done(); set = null; };

  async function build() {
    const mine = ++turn; if (document.documentElement.classList.contains('gift')) screen.replaceChildren(); else if (!set) { const c = document.createElement('canvas'), from = still(), k = Math.min(from.width, from.height); c.width = c.height = 540; c.getContext('2d').drawImage(from, (from.width - k) / 2, from.height - k, k, k, 0, 0, 540, 540); screen.replaceChildren(c); } strike(); busy = false; word(); say(''); shelf.dataset.wait = document.documentElement.classList.contains('gift') ? window.gift[1] : 'Setting the scene'; await new Promise((r) => setTimeout(r, 60));
    try {
      const { studio } = await import('./film.js'), scene = PLACES[place] ? starring(await PLACES[place](), { who, say: place === 'hello' ? words() : undefined }) : drawing({ ...posed(who, kit), seconds: 8 });
      if (mine !== turn) return; const made = await studio(scene, SHAPE); if (mine !== turn) return made.done();
      set = made; set.canvas.addEventListener('webglcontextlost', () => { if (mine === turn && lost++ < 3) build(); });        // a graphics card short of memory can drop a picture: make it again
      screen.replaceChildren(set.canvas); set.still(); if (!calm.matches) set.play();
    } catch (e) { if (mine === turn) say(sorry(e)); } finally { if (mine === turn) delete shelf.dataset.wait; }
  }

  // The last one drawn has the lead until somebody says otherwise. A green one starts on the table: in the pond it would be one more leaf.
  const lead = () => { $('#recast').hidden = who.length < 2 || place === 'paper'; $('#spell').hidden = place !== 'hello'; if (place !== 'hello') $('#lost').textContent = ''; };
  const stand = (p) => { place = p; document.querySelector(`[name=place][value=${p}]`).checked = true; };
  $('#recast').onclick = () => { who = [...who.slice(1), who[0]]; for (const k of Object.keys(films)) delete films[k]; $('#code').textContent = sceneCode(who); build(); };

  // Any word they type, in any language, on three rows at most. An emoji has no clay letter, and is said to be missing.
  const TWO = { ß: 'SS', '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '❤': '♥', '💖': '♥', '💕': '♥' };
  const words = () => {
    const all = [...new Intl.Segmenter().segment($('#word').value.replace(/\uFE0F/g, '').replace(/[ß’‘“”–—…❤💖💕]/gu, (c) => TWO[c]).toUpperCase().normalize('NFC'))].map((s) => s.segment), good = (c) => c === ' ' || kit.canSpell(c), lost = [...new Set(all.filter((c) => !good(c)))], text = all.filter(good).join('').replace(/ +/g, ' ').trim();
    $('#lost').textContent = lost.length ? `There is no clay letter for ${lost.slice(0, 6).join(' ')} yet.${text ? '' : ' It says HELLO until then.'}` : ''; return text || 'HELLO';
  };
  const fileName = () => `my-clay-${place === 'hello' ? words().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'words' : place}`;
  let typing = 0; $('#word').oninput = () => { clearTimeout(typing); typing = setTimeout(() => { delete films.hello; build(); }, 700); };
  $('#word').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };

  let key = '';
  const show = () => {
    finish(); who = recipe(); if (!who.length) return; if (key !== encode(who)) { key = encode(who); for (const k of Object.keys(films)) delete films[k]; }
    setOpen(true); $('#code').textContent = sceneCode(who); shelf.showModal(); $('#shelfName').focus(); if (!asked) stand(who[0].ops[0].color === 'leaf' ? 'hello' : 'pond'); lead(); build();
  };
  $('#keep').onclick = show;
  // A link to a film opens on the film, words and all.
  if (given && Object.hasOwn(PLACES, given.place)) {
    asked = true; stand(given.place); if (given.words) $('#word').value = given.words.slice(0, 40);
    const [title, back] = [$('#shelfName'), $('#close')].map((el) => { const was = el.textContent; return (t) => { el.textContent = t ?? was; }; });
    title(window.gift?.[0]); back(tr('back', 'Draw one back')); shelf.addEventListener('close', () => { title(); back(); document.documentElement.classList.remove('gift'); word(); }, { once: true }); show();
  }
  for (const r of document.querySelectorAll('[name=place]')) r.onchange = () => { place = r.value; asked = true; lead(); build(); };
  shelf.addEventListener('close', () => { turn++; strike(); setOpen(false); });
  $('#close').onclick = $('#cross').onclick = () => shelf.close(); shelf.onclick = (e) => { if (e.target === shelf) shelf.close(); };
  filmButton.onclick = async () => {
    if (busy || !set) return; const mine = turn, ready = films[place]; busy = true; filmButton.setAttribute('aria-disabled', 'true');
    try {
      set.pause(); say('');
      const f = films[place] ??= await set.film((p) => { if (mine !== turn) throw new Error('stopped'); filmButton.style.setProperty('--done', `${p * 100}%`); filmButton.textContent = `${tr('shooting', 'Shooting')} ${Math.round(p * 100)}%`; });
      say(!ready && sharable(f.blob, `x.${f.ext}`) ? tr('tap', 'It is ready. One more tap sends it.') : await handOver(f.blob, `${fileName()}.${f.ext}`), true);   // the share sheet needs a fresh tap
    } catch (e) { if (mine === turn) say(sorry(e)); } finally { filmButton.style.setProperty('--done', '0%'); filmButton.removeAttribute('aria-disabled'); if (mine === turn) { busy = false; word(); if (!calm.matches) set?.play(); } }
  };
  $('#savePicture').onclick = async () => { if (busy || !set) return; set.pause(); try { say(await handOver(await set.picture(), `${fileName()}.png`)); } catch (e) { say(e.message); } if (!calm.matches) set?.play(); };
  $('#copyLink').onclick = async () => say(await copy(`${location.href.split('#')[0]}#${encode([...who].reverse())}.${place}${place === 'hello' ? '.' + encodeURIComponent($('#word').value.trim()).replace(/\./g, '%2E') : ''}`, tr('copied', 'Copied. Whoever opens it sees this film.')));
  $('#copyPage').onclick = async () => { const p = posed(who, kit); say(await copy(place === 'paper' ? pageCode(p.who, null, `, tall: ${p.tall.toFixed(2)}, middle: ${p.middle.toFixed(2)}`) : pageCode(who, SETS[place], place === 'hello' ? `, say: ${JSON.stringify(words())}` : ''), 'Copied. It is a whole page: save it as an .html file, or take the parts you need.')); };
  $('#copyCode').onclick = async () => say(await copy(`Use the claymation skill (npx skills add fournarin/claymation) to put this creature ${SCENES[place]}, as a 6 second loop.\n\nI drew it. Save it as creature.js; perform() in the skill's scenes/doodle.js builds it.\n\n\`\`\`js\n${sceneCode(who)}\`\`\`\n`, 'Copied. Paste it to your agent and change the scene to anything you like.'));
}
