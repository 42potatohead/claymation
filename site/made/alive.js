// Plays a piece that has no picture of its own on our front page, live from the maker's repository at the one version we
// have read (`live` in pieces.mjs), so nothing is copied here and what plays never changes by itself. It runs in a closed
// frame: no access to this page, no storage, no links. Until its first frame is ready, or when it can't play, the title stays.
const film = ({ from, stage, scene }, three) => `<!doctype html><style>html,body,canvas{display:block;width:100%;height:100%;margin:0;overflow:hidden}</style>
<script type="importmap">${JSON.stringify({ imports: three })}<\/script><canvas></canvas><script type="module">
import { mountStage } from '${from}${stage}';
import * as scene from '${from}${scene}';
const canvas = document.querySelector('canvas');
const clay = await mountStage({ canvas, scene, maxPixels: 1.1e6 });
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver(([e]) => e.isIntersecting ? clay.play() : clay.pause()).observe(canvas);
requestAnimationFrame(() => parent.postMessage('alive', '*'));
<\/script>`;

const three = JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;
for (const k in three) three[k] = new URL(three[k], document.baseURI).href;
const start = (box) => {
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts'; frame.tabIndex = -1; frame.ariaHidden = 'true'; frame.referrerPolicy = 'no-referrer';
  frame.srcdoc = film(box.dataset, three);
  addEventListener('message', (e) => { if (e.source === frame.contentWindow && e.data === 'alive') box.classList.add('alive'); });
  box.append(frame);
};
// Only for people who scroll down to it, and not for those who ask to save data.
if (!navigator.connection?.saveData) for (const box of document.querySelectorAll('.onair')) {
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); start(box); } }, { rootMargin: '200px' }).observe(box);
}
