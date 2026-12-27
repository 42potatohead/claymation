// The creature as a film, made in the page: every frame of the loop is posed and drawn once, in its own stage, so
// nothing depends on how fast the machine is. WebCodecs and a small MP4 muxer where the browser has H.264;
// otherwise the browser records the canvas in real time.
import * as THREE from 'three';
import { createStage } from '../lib/claystage.js';
import { printOnPaper } from './paper.js';

const LAPS = 2, FPS = 24;            // twice round, since a four second clip is short for a post

async function studio(scene, { width, height, drawWord, ink }) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  const stage = await createStage(scene, { renderer, width, height });
  const paper = printOnPaper(stage); paper.ink.set(ink); paper.draw(width, height, (c) => drawWord(c, width, height));
  return { canvas, stage, done() {
    stage.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    paper.dispose(); renderer.dispose(); renderer.forceContextLoss();
  } };
}

export async function picture(scene, opts) {
  const s = await studio(scene, opts);
  try { s.stage.shoot(s.stage.meta.still); return await new Promise((r, no) => s.canvas.toBlob((b) => (b ? r(b) : no(new Error('The picture did not come out. Try again.'))), 'image/png')); } finally { s.done(); }
}

const breathe = () => new Promise((r) => setTimeout(r, 0));

export async function film(scene, { onProgress = () => {}, ...opts }) {
  const s = await studio(scene, opts), { canvas, stage } = s, { width, height } = opts;
  const poses = Math.round(stage.meta.seconds * stage.meta.fps), hold = FPS / stage.meta.fps;
  try {
    const config = { codec: 'avc1.640028', width, height, bitrate: 9e6, framerate: FPS };
    const able = typeof VideoEncoder === 'function' && (await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported;
    if (able) {
      const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.js');
      const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width, height, frameRate: FPS }, fastStart: 'in-memory' });
      let failed = null;
      const enc = new VideoEncoder({ output: (chunk, m) => muxer.addVideoChunk(chunk, m), error: (e) => { failed = e; } });
      enc.configure(config);
      try {
      for (let lap = 0, n = 0; lap < LAPS; lap++) for (let f = 0; f < poses; f++) {
        if (failed) throw failed;
        stage.shoot(f / stage.meta.fps);
        for (let h = 0; h < hold; h++, n++) {
          const frame = new VideoFrame(canvas, { timestamp: Math.round((n * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
          enc.encode(frame, { keyFrame: n % 48 === 0 }); frame.close();
        }
        onProgress((lap * poses + f + 1) / (LAPS * poses));
        await breathe();
        while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 10));
      }
      await enc.flush(); if (failed) throw failed;
      } finally { if (enc.state !== 'closed') enc.close(); }
      muxer.finalize();
      return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
    }
    const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t));
    if (!type) throw new Error('This browser cannot record video. Save a picture instead.');
    const rec = new MediaRecorder(canvas.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 9e6 }), parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const ended = new Promise((r) => { rec.onstop = r; });
    stage.shoot(0); rec.start();
    const t0 = performance.now(), total = LAPS * poses;
    try {
    for (let i = 0; i < total; i++) {
      stage.shoot((i % poses) / stage.meta.fps); onProgress((i + 1) / total);
      await new Promise((r) => setTimeout(r, Math.max(0, t0 + (i + 1) * 1000 / stage.meta.fps - performance.now())));
    }
    } finally { rec.stop(); }
    await ended;
    return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
  } finally { s.done(); }
}
