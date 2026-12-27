// Films the site's front page for the README: the real page in a real Chrome, driven pose by pose so every frame is
// caught, with a ring drawn where the finger is. Needs Chrome (CHROME=path if it isn't found) and ffmpeg.
//   npm run toy     writes gallery/toy.webp, out/toy.mp4 and gallery/social-preview.jpg (the 1280x640 card for link
//                   previews: upload it in the repository's settings too)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';

const repo = path.resolve(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'toy-reel-'));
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
  await js(`toy.stage.pause(); toy.stage.play = () => {}; document.head.insertAdjacentHTML('beforeend', '<style>.top{display:none!important}#fingertip{position:fixed;width:54px;height:54px;margin:-27px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px #0003;pointer-events:none;z-index:9;transition:none}#fingertip.on{width:42px;height:42px;margin:-21px;background:#fff5}</style>'); document.body.insertAdjacentHTML('beforeend','<div id="fingertip"></div>')`);
};

// ---- the take: one line per beat, in poses
let shots = 0, at = [W * 0.93, H * 0.2];
const pose = async (n = 1) => { for (let i = 0; i < n; i++) { await js(`toy.stage.step(1 / ${FPS} + 1e-6)`); await picture(path.join(tmp, `f${String(shots++).padStart(4, '0')}.png`)); } };
const mouse = (type, buttons = 0) => send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
const put = async (x, y, buttons = 0) => { at = [x, y]; await js(`Object.assign(document.querySelector('#fingertip').style, { left: '${x}px', top: '${y}px' })`); await mouse('mouseMoved', buttons); };
const glide = async (x, y, n) => { const [a, b] = at; for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * (3 - 2 * k); await put(a + (x - a) * e, b + (y - b) * e); await pose(); } };
const down = async (hold) => { await js(`document.querySelector('#fingertip').className = 'on'`); await mouse('mousePressed', 1); await pose(hold); };
const up = async (after) => { await js(`document.querySelector('#fingertip').className = ''`); await mouse('mouseReleased'); await pose(after); };
const tap = async (selector, n, after) => { const [x, y] = await js(`(() => { const r = document.querySelector('${selector}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await glide(x, y, n); await down(1); await up(after); };

try {
  await open(W, H); await put(...at); await pose(3);
  await glide(W * 0.52, H * 0.66, 7); await down(5); await up(5);
  await glide(W * 0.455, H * 0.29, 5); await down(4); await up(5);
  await tap('[data-colors=sky]', 7, 5); await tap('[data-part=top]', 4, 8); await tap('[data-part=legs]', 4, 8);
  await glide(W * 0.47, H * 0.6, 6); await down(4); await up(4);
  // the same two strangers every time this is run
  await js(`{ let n = 5; Math.random = () => ((n = (n * 48271) % 2147483647) / 2147483647); }`);
  await tap('#surprise', 7, 13); await tap('#surprise', 1, 13);
  const frames = ['-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.png')];
  fs.mkdirSync(path.join(repo, 'out'), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...frames, '-r', '24', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', path.join(repo, 'out/toy.mp4')]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...frames, '-vf', 'scale=960:-1:flags=lanczos', '-c:v', 'libwebp_anim', '-quality', '72', '-compression_level', '4', '-loop', '0', path.join(repo, 'gallery/toy.webp')]);
  await open(1280, 640, '#10000110.1.jU_DkoaH');
  await js(`document.head.insertAdjacentHTML('beforeend', '<style>.tools,.hint,#fingertip{display:none!important}</style>')`); await wait(300);
  await js(`toy.stage.shoot(0.25)`); await picture(path.join(repo, 'gallery/social-preview.jpg'), 'jpeg');
  console.log(`${shots} poses, ${(shots / FPS).toFixed(1)} s`);
} finally { browser.kill(); server.close(); await wait(400); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); }
