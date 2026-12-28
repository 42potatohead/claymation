// render.mjs --light: a name from the light rigs, or a clear message instead of a black picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { LIGHTS } from '../skills/claymation/assets/lib/claykit.js';

const skill = path.resolve(import.meta.dirname, '..', 'skills', 'claymation');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clay-light-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const run = (...a) => execFileSync(process.execPath, [path.join(skill, 'scripts/render.mjs'), path.join(skill, 'assets/scenes/bunny.js'), '--size', '160x160', '--ss', '1', ...a], { encoding: 'utf8', stdio: 'pipe' });

test('a misspelt --light stops before rendering and lists the names it knows', () => {
  const out = path.join(tmp, 'typo');
  assert.throws(() => run('--still', '0', '--light', 'goldn', '--out', out), (e) => {
    assert.equal(e.status, 1);
    assert.match(e.stderr, new RegExp(`Unknown --light goldn\\. Use ${Object.keys(LIGHTS).join(', ')}\\.`));
    assert.doesNotMatch(e.stderr, /THREE\.Color/);
    return true;
  });
  assert.equal(fs.existsSync(out + '.png'), false, 'no picture is written');
});

test('a known --light still renders', () => {
  run('--still', '0', '--light', 'golden', '--out', path.join(tmp, 'golden'));
  assert.ok(fs.statSync(path.join(tmp, 'golden.png')).size > 0);
});
