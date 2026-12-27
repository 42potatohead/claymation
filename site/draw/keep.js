// Taking it home: a film, a picture, a link or the code. The file arrives after the page can be drawn on.
const $ = (s) => document.querySelector(s);
const SHAPE = { width: 1080, height: 1350 };

// The film's own framing: everyone centred on the sheet, as large as they fit.
export function posed(who, kit) {
  const all = who.map(({ seed, ops }) => { const d = kit.doodle([], { seed, eyes: false }); ops.forEach((o) => (o.stroke ? d.add({ points: o.stroke, local: d.pieces.length > 0 }) : o.limb && d.pull(o.limb, true))); const [ox, oy] = d.origin, box = { left: ox + d.left, right: ox + d.right, top: Math.max(0, oy + d.foot) + d.height }; d.dispose(); return box; });
  const left = Math.min(...all.map((b) => b.left)), right = Math.max(...all.map((b) => b.right)), top = Math.max(...all.map((b) => b.top)), mid = (left + right) / 2;
  return { who: who.map((w) => ({ ...w, ops: w.ops.map((o, i) => (i ? o : { ...o, stroke: o.stroke.map(([x, y]) => [x - mid, y]) })) })), tall: Math.max(1.5, top * 1.32, (right - left) * 1.42), middle: top * 0.5 };
}

export function keep({ recipe, encode, sceneCode, drawing, kit, setOpen }) {
  const shelf = $('#shelf'), note = $('#note'), shot = $('#shot'), clip = $('#clip'), filmButton = $('#saveFilm');
  const studio = () => import('./film.js'), media = {};
  const cache = async (kind, t, make) => { if (media[kind]?.key !== t.key) media[kind] = { key: t.key, value: await make() }; return media[kind].value; };
  const save = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  const sharable = (blob, file) => { const f = new File([blob], file, { type: blob.type }); return matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] }) ? f : null; };
  const handOver = async (blob, file) => {
    const f = sharable(blob, file);
    if (f) { try { await navigator.share({ files: [f] }); return 'Sent.'; } catch (e) { if (e.name === 'AbortError') return 'Not sent. It is still here if you want it.'; } }
    save(blob, file); return `Saved as ${file}.`;
  };
  const scene = (t) => drawing({ ...posed(t.who, kit), seconds: 8 });
  const show = (el, blob) => { if (el.src) URL.revokeObjectURL(el.src); el.src = URL.createObjectURL(blob); };
  const tell = async (fn) => { try { note.textContent = await fn(); } catch (e) { note.textContent = e.message; } };
  const copy = async (text, done) => { try { await navigator.clipboard.writeText(text); return done; } catch { return `Could not copy. Here it is: ${text}`; } };
  const word = (t) => { const f = media.film; filmButton.textContent = f?.key === t.key && sharable(f.value.blob, `x.${f.value.ext}`) ? 'Share the film' : 'Save the film'; };
  const poster = (t) => cache('picture', t, async () => (await studio()).picture(scene(t), SHAPE));
  let showing = null;

  $('#keep').onclick = async () => {
    const who = recipe(); if (!who.length) return; const t = showing = { who, key: encode(who) };
    setOpen(true); clip.hidden = true; shot.hidden = false; shot.removeAttribute('src'); note.textContent = ''; word(t); $('#code').textContent = sceneCode(who); shelf.showModal();
    await new Promise((r) => setTimeout(r, 60));
    try { const blob = await poster(t); if (showing === t) show(shot, blob); } catch (e) { note.textContent = e.message; }
  };
  shelf.addEventListener('close', () => { showing = null; setOpen(false); clip.pause(); });
  $('#close').onclick = () => shelf.close(); shelf.onclick = (e) => { if (e.target === shelf) shelf.close(); };
  filmButton.onclick = async () => {
    const t = showing, ready = media.film?.key === t.key, gone = () => showing !== t; if (filmButton.getAttribute('aria-disabled') === 'true') return; filmButton.setAttribute('aria-disabled', 'true');
    try {
      const { blob, ext } = await cache('film', t, async () => (await studio()).film(scene(t), { ...SHAPE, onProgress(p) { if (gone()) throw new Error('stopped'); filmButton.style.setProperty('--done', `${p * 100}%`); filmButton.textContent = `Shooting ${Math.round(p * 96)} of 96`; } }));
      if (gone()) return;
      if (!ready) show(clip, blob);
      clip.hidden = false; shot.hidden = true; clip.play().catch(() => {});
      note.textContent = !ready && sharable(blob, `x.${ext}`) ? 'The film is ready.' : await handOver(blob, `my-clay.${ext}`);   // the share sheet needs a fresh tap
    } catch (e) { if (!gone()) note.textContent = e.message; } finally { filmButton.style.setProperty('--done', '0%'); filmButton.removeAttribute('aria-disabled'); word(showing ?? t); }
  };
  $('#savePicture').onclick = () => { const t = showing; tell(async () => handOver(await poster(t), 'my-clay.png')); };
  $('#copyLink').onclick = () => tell(() => copy(location.href, 'Link copied.'));
  $('#copyCode').onclick = () => tell(() => copy(sceneCode(showing.who), 'Code copied. Save it as creature.js.'));
}
