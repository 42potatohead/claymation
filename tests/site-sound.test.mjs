// The sounds of the front page: the Mute button's choice is kept, and a muted page makes no sound at all.
import test from 'node:test';
import assert from 'node:assert/strict';

let visits = 0;
const visit = () => import(`../site/draw/sound.js?visit=${++visits}`); // a fresh copy each time, like a page load
const keep = (storage) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...storage });
const memory = () => { const kept = new Map(); return { value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) } }; };

test('a mute is still there on the next visit, and so is an unmute', async () => {
  keep(memory());
  let sound = await visit(); assert.equal(sound.soundOn(), true, 'on for a first visit');
  sound.setSound(false); assert.equal(sound.soundOn(), false);
  sound = await visit(); assert.equal(sound.soundOn(), false, 'muted from the start');
  sound.setSound(true); sound = await visit(); assert.equal(sound.soundOn(), true);
});

test('a page left muted makes no sound, not even an audio context', async () => {
  let made = 0; globalThis.window = { AudioContext: class { constructor() { made++; throw new Error('made'); } } };
  keep(memory()); (await visit()).setSound(false);
  const sound = await visit(); sound.plop(); sound.thup(); sound.squeak(); assert.equal(made, 0);
  sound.setSound(true); assert.throws(() => sound.plop(), /made/); assert.equal(made, 1);
  delete globalThis.window;
});

test('where nothing can be kept the button still works, only for this visit', async () => {
  for (const storage of [{ get() { throw new Error('blocked'); } }, { value: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } } }, { value: undefined }]) {
    keep(storage); const sound = await visit(); assert.equal(sound.soundOn(), true); sound.setSound(false); assert.equal(sound.soundOn(), false);
  }
});
