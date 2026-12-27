// Films the site's front page for the README: the real page in a real Chrome, driven pose by pose so every frame is
// caught, with a dot where the finger is. Needs Chrome (CHROME=path if it isn't found) and ffmpeg.
//   npm run clip    writes gallery/draw.webp, out/draw.mp4 and gallery/social-preview.jpg (the 1280x640 card for link
//                   previews: upload it in the repository's settings too)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';

const repo = path.resolve(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'draw-reel-'));
const [W, H] = [1200, 675], FPS = 12, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium'].find((f) => fs.existsSync(f));
if (!chrome) throw new Error('Chrome not found. Set CHROME to its path.');

execFileSync(process.execPath, [path.join(repo, 'site/build.mjs'), path.join(tmp, 'site')]);
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', jpg: 'image/jpeg', mp4: 'video/mp4' };
const server = http.createServer((q, r) => {
  let f = path.join(tmp, 'site', decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
await new Promise((r) => server.once('listening', r));
const port = 9500 + Math.floor(Math.random() * 300);
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, 'profile')}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let tab; for (let i = 0; i < 80 && !tab; i++) { await wait(150); tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) waiting.get(d.id)(d.result); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const picture = async (file, format = 'png') => { const s = await send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 90 } : {}) }); fs.writeFileSync(file, Buffer.from(s.data, 'base64')); };
const open = async (width, height, hash = '') => {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${hash}` });
  for (let i = 0; i < 200 && !await js(`document.documentElement.classList.contains('live')`); i++) await wait(100);
  await js(`draw.stage.pause(); draw.stage.play = () => {}; if (!location.hash) document.querySelector('#clear').click(); document.head.insertAdjacentHTML('beforeend', '<style>header,.say,.hint,.acts,.under,.sketch{display:none!important}.table{--h:100svh!important}#tip{position:fixed;width:26px;height:26px;margin:-13px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 5px #0007;pointer-events:none;z-index:9;transition:none}#tip.on{transform:scale(.75);background:#fff}</style>'); document.body.insertAdjacentHTML('beforeend','<div id="tip"></div>'); dispatchEvent(new Event('resize'))`); await wait(300);
};

// ---- the take: one line per beat, in poses
let shots = 0, at = [W * 0.9, H * 0.3];
const pose = async (n = 1) => { for (let i = 0; i < n; i++) { await js(`draw.stage.step(1 / ${FPS} + 1e-6)`); await picture(path.join(tmp, `f${String(shots++).padStart(4, '0')}.png`)); } };
const mouse = (type, buttons = 0) => send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
const put = async (x, y, buttons = 0) => { at = [x, y]; await js(`Object.assign(document.querySelector('#tip').style, { left: '${x}px', top: '${y}px' })`); await mouse('mouseMoved', buttons); };
const glide = async (x, y, n) => { const [a, b] = at; for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * (3 - 2 * k); await put(a + (x - a) * e, b + (y - b) * e); await pose(); } };
const down = async () => { await js(`document.querySelector('#tip').className = 'on'`); await mouse('mousePressed', 1); };
const up = async (after) => { await js(`document.querySelector('#tip').className = ''`); await mouse('mouseReleased'); await pose(after); };
// a line drawn through these points in n poses, with a hand's curve between them
const smooth = (p, k = 8) => p.slice(0, -1).flatMap((b, i) => { const a = p[i - 1] ?? b, c = p[i + 1], d = p[i + 2] ?? c; return Array.from({ length: k }, (_, j) => { const t = j / k; return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); }); }).concat([p.at(-1)]);
const stroke = async (points, n, after) => { const line = smooth(points); await glide(...line[0], 5); await down(); for (let i = 1; i <= n; i++) { const from = Math.round((i - 1) / n * (line.length - 1)), to = Math.round(i / n * (line.length - 1)); for (let k = from + 1; k <= to; k++) await put(...line[k], 1); await pose(); } await up(after); };
const box = (points, x, floor, size) => points.map(([a, b]) => [x + (a - 50) / 100 * size, floor + (b - 97) / 100 * size]);
const lump = async (name) => { const [x, y] = await js(`(() => { const r = document.querySelector('[data-color=${name}]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await glide(x, y, 6); await down(); await pose(1); await up(1); };

const CAT = [[8, 64], [12, 40], [10, 20], [11, 7], [20, 14], [28, 20], [36, 20], [45, 12], [53, 5], [54, 20], [54, 34], [59, 47], [68, 51], [76, 48], [83, 38], [87, 28], [94, 28], [95, 37], [90, 52], [80, 62], [65, 67], [62, 80], [61, 96], [54, 98], [48, 96], [47, 75], [37, 73], [28, 75], [26, 97], [19, 98], [13, 96], [13, 74], [8, 65]];
const BLOB = [[50, 12], [70, 16], [84, 32], [88, 52], [82, 72], [66, 82], [48, 83], [28, 78], [16, 62], [14, 40], [24, 22], [40, 13], [50, 13]];

try {
  await js(`0`); await open(W, H); const floor = H * 0.824; await put(...at);
  await js(`{ let n = 5; Math.random = () => ((n = (n * 48271) % 2147483647) / 2147483647); document.querySelector('[data-color=tomato]').click(); }`);
  const on = async (who, points) => js(`${JSON.stringify(points)}.map((p) => draw.where(draw.beings[${who}], p))`), act = (who, name) => js(`draw.beings[${who}].life.play('${name}')`);
  await stroke(box(CAT, W * 0.67, floor, H * 0.52), 17, 22); if (await js(`draw.beings[0].d.pieces.length !== 1 || draw.beings[0].d.height < 1`)) throw new Error('the cat came out wrong: run it again on a quieter machine'); await act(0, 'hop'); await pose(8); shots = 0;     // the clip opens with the cat already standing there
  await act(0, 'wave'); await pose(7);
  await lump('sky'); await stroke(box(BLOB, W * 0.32, floor, H * 0.42), 11, 31);
  // two legs. It stands up on the first, so the second starts from where its body is by then
  await stroke(await on(1, [[-0.2, 0.12], [-0.21, -0.12], [-0.22, -0.3]]), 4, 9);
  await stroke(await on(1, [[0.2, 0.2], [0.22, -0.1], [0.23, -0.33]]), 4, 7);
  // a tug on each side, and it has arms to wave
  await stroke(await on(1, [[-0.42, 0.5], [-0.62, 0.66], [-0.84, 0.98]]), 7, 5);
  await stroke(await on(1, [[0.42, 0.5], [0.6, 0.46], [0.78, 0.3]]), 6, 6);
  await glide(W * 0.5, H * 0.12, 3); await act(1, 'dance'); await act(0, 'wave'); await pose(9); await act(0, 'hop'); await pose(12);
  // the same two, in sets from the page's own Keep it dialog
  const hash = await js(`location.hash`);
  for (const [set, from, n, say] of [['lily-pond', 0, 32], ['balloon-hill', 2.2, 24], ['clay-letters', 0.1, 26, 'HAPPY NEW YEAR']]) {
    await js(`Promise.all([import('./draw/film.js'), import('./scenes/doodle.js'), import('./scenes/${set}.js')]).then(async ([f, d, show]) => { window.reel?.done(); document.querySelector('#reel')?.remove(); window.reel = await f.studio(d.starring(show, { who: draw.recipe().reverse(), say: ${JSON.stringify(say)}, size: [${W}, ${H}] }), { width: ${W}, height: ${H}, label: '' }); const c = reel.canvas; c.id = 'reel'; c.style = 'position:fixed;inset:0;z-index:20'; document.body.append(c); })`);
    for (let i = 0; i < n; i++) { await js(`reel.stage.shoot(${from} + ${i} / ${FPS})`); await picture(path.join(tmp, `f${String(shots++).padStart(4, '0')}.png`)); }
  }
  await js(`{ const c = document.createElement('canvas'); c.width = ${W}; c.height = ${H}; c.style = 'position:fixed;inset:0;z-index:21'; const pen = c.getContext('2d'), k = ${W} / 1080, line = (font, y, t) => { pen.font = font; pen.fillText(t, ${W} / 2, ${H} / 2 + y * k); }; pen.fillStyle = '#f3e7d3'; pen.fillRect(0, 0, ${W}, ${H}); pen.fillStyle = '#2b2422'; pen.textAlign = 'center'; line('900 extra-condensed ' + 190 * k + 'px Archivo, sans-serif', 10, 'Draw yours.'); line('600 ' + 38 * k + 'px Archivo, sans-serif', 90, 'fournarin.github.io/claymation'); document.body.append(c); }`);
  for (let i = 0; i < 18; i++) await picture(path.join(tmp, `f${String(shots++).padStart(4, '0')}.png`));
  const frames = ['-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.png')];
  fs.mkdirSync(path.join(repo, 'out'), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...frames, '-r', '24', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', path.join(repo, 'out/draw.mp4')]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...frames, '-vf', 'scale=960:-1:flags=lanczos', '-c:v', 'libwebp_anim', '-quality', '72', '-compression_level', '4', '-loop', '0', path.join(repo, 'gallery/draw.webp')]);
  await open(1280, 640, hash); await js(`draw.stage.pause(); document.querySelector('#tip').remove(); document.querySelector('.say .what').textContent = 'claymation · open source, three.js'; document.head.insertAdjacentHTML('beforeend', '<style>.lumps{visibility:hidden}.say{display:block!important;top:64px!important}.say h1{opacity:1!important;font-size:112px!important}.say .what{opacity:1!important;font-size:27px!important;max-width:none!important;white-space:nowrap;margin-top:26px!important}</style>')`);
  await js(`for (const b of draw.beings) { b.life.play('look'); b.d.origin[0] = b.d.origin[0] * 0.8 + 0.95; } draw.stage.step(1 / 12 + 1e-6)`);
  await picture(path.join(repo, 'gallery/social-preview.jpg'), 'jpeg');
  console.log(`${shots} poses, ${(shots / FPS).toFixed(1)} s`);
} finally { browser.kill(); server.close(); await wait(400); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); }
