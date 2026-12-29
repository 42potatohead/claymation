// Number keys 1 to 8 pick the front-page clay colours left to right, without stealing typing or browser shortcuts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLORS } from '../skills/claymation/assets/scenes/doodle.js';
import { colorFromKey } from '../site/draw/keys.js';

const names = Object.keys(COLORS);
const target = (matched = '') => ({
  isContentEditable: false,
  closest: (sel) => (matched && sel.includes(matched) ? {} : null),
});
const key = (k, extra = {}) => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  repeat: false,
  isComposing: false,
  target: target(),
  ...extra,
});

test('1 to 8 pick the eight clay colours left to right', () => {
  assert.equal(names.length, 8);
  names.forEach((name, i) => {
    assert.equal(colorFromKey(key(String(i + 1)), names), name);
  });
});

test('keys outside the palette are ignored', () => {
  for (const k of ['0', '9', 'a', '!', 'ArrowRight', 'Enter', '']) {
    assert.equal(colorFromKey(key(k), names), null, k);
  }
  assert.equal(colorFromKey(key('3'), names.slice(0, 2)), null);
});

test('shifted number keys that still report a digit (e.g. AZERTY) still pick a colour', () => {
  assert.equal(colorFromKey(key('1', { shiftKey: true }), names), names[0]);
});

test('Ctrl, Cmd, Alt, repeat and IME composition are left alone', () => {
  for (const extra of [
    { ctrlKey: true },
    { metaKey: true },
    { altKey: true },
    { repeat: true },
    { isComposing: true },
  ]) {
    assert.equal(colorFromKey(key('1', extra), names), null, JSON.stringify(extra));
  }
});

test('typing fields and dialogs are left alone', () => {
  for (const sel of ['input', 'textarea', 'select', 'dialog', '[contenteditable]']) {
    assert.equal(colorFromKey(key('2', { target: target(sel) }), names), null, sel);
  }
  assert.equal(colorFromKey(key('2', { target: { isContentEditable: true, closest: () => null } }), names), null);
  assert.equal(colorFromKey(key('2', { target: { isContentEditable: false, closest: () => null } }), names), names[1]);
});

test('a missing target or closest method does not throw', () => {
  assert.equal(colorFromKey(key('4', { target: undefined }), names), names[3]);
  assert.equal(colorFromKey(key('4', { target: {} }), names), names[3]);
});
