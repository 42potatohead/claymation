// Pad Hop's page in a real Chrome, with storage blocked and in a hidden tab. Skipped where no Chrome is found.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, findChrome, wait } from './chrome.mjs';

const chrome = findChrome(), skip = chrome ? false : 'no Chrome here (set CHROME to its path)';
const root = path.join(import.meta.dirname, '../skills/claymation'), cdn = /^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//;
let srv, browser;
after(() => { browser?.close(); srv?.close(); });

async function open({ init, mobile = false } = {}) {
  srv ??= await serve(root); browser ??= await launch({ chrome });
  const t = await browser.open(); await t.size(640, 480, { mobile });
  // The page asks a CDN for three.js. Answer with the installed copy, so the test needs no network.
  t.listen('Fetch.requestPaused', ({ requestId, request }) => t.send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }, { name: 'access-control-allow-origin', value: '*' }], body: fs.readFileSync(path.join(root, 'node_modules/three', request.url.replace(cdn, ''))).toString('base64') }));
  await t.send('Fetch.enable', { patterns: [{ urlPattern: 'https://cdn.jsdelivr.net/npm/three@*' }] });
  await t.go(`http://127.0.0.1:${srv.address().port}/assets/games/pad-hop/`, { init });
  return t;
}

async function play(init) {
  const t = await open({ init });
  // Hop forward without looking, run after run, until one gets past the first row and its card says so. Two seconds
  // between presses leave time for the card: it comes up 0.7 s after a fall, and a press from 0.6 s on starts a new run.
  const hop = `(/best yet/.test(document.querySelector('#card')?.textContent) || (dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' })), false))`;
  assert.ok((await t.until(hop, 120000, 2000)) >= 0, `the end card of a record run comes up: ${JSON.stringify(t.logs)}`);
  const best = Number(await t.js(`document.querySelector('#best').textContent`));
  const errors = t.logs.filter(([kind]) => kind === 'exception');
  await t.close();
  return { best, errors };
}

test('the game runs to the end card when reading storage throws', { skip, timeout: 180000 }, async () => {
  const { best, errors } = await play(`Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });`);
  assert.ok(best > 0, 'the best score counts for this visit'); assert.deepEqual(errors, []);
});

test('the game runs to the end card when storage is full', { skip, timeout: 180000 }, async () => {
  const { best, errors } = await play(`Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };`);
  assert.ok(best > 0, 'the best score counts for this visit'); assert.deepEqual(errors, []);
});

const card = `(document.querySelector('#card').hidden ? '' : document.querySelector('#cardText').textContent)`;
// The page keeps its stage to itself, so the test reads the picture: two looks half a second apart differ while it moves.
const moves = async (t) => { const look = () => t.send('Page.captureScreenshot', { format: 'png' }).then((r) => r.data), a = await look(); await wait(500); return a !== await look(); };
// A second tab in front hides the first, as it does for a player.
async function switchAway(t) {
  const other = await browser.open(); await other.send('Page.bringToFront');
  assert.ok((await t.until('document.hidden', 10000)) >= 0, 'the page is hidden'); await wait(300);
  await t.send('Page.bringToFront'); await other.close();
  assert.ok((await t.until('!document.hidden', 10000)) >= 0, 'the page is back'); await wait(300);
}

// One test for each kind of screen: the two together ran past the time limit on a slow machine.
for (const mobile of [false, true]) {
  test(`switching tabs mid-run pauses until the player carries on, ${mobile ? 'by touch' : 'with keys'}`, { skip, timeout: 180000 }, async () => {
    const t = await open({ mobile });
    const carryOn = () => (mobile ? t.touch([[320, 300]]) : t.js(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }))`));
    assert.ok((await t.until(`/hop forward/.test(${card})`, 60000)) >= 0, 'the title card comes up');
    await switchAway(t);
    assert.match(await t.js(card), /hop forward/, 'the title card stays');
    // A step sideways on the bank starts the run and cannot end it.
    await t.js(`dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }))`);
    assert.equal(await t.js(card), ''); assert.ok(await moves(t), 'the pond moves');
    await switchAway(t);
    assert.match(await t.js(card), mobile ? /Tap to carry on/ : /Press P to carry on/);
    assert.equal(await moves(t), false, 'the pond waits');
    await carryOn();
    assert.equal(await t.js(card), ''); assert.ok(await moves(t), 'the pond moves again');
    assert.deepEqual(t.logs.filter(([kind]) => kind === 'exception'), []);
    await t.close();
  });
}
