// The page of things other people made: nobody's picture is shown without a yes, and the committed page matches what
// site/made/build.mjs makes from pieces.mjs.
// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PIECES } from '../site/made/pieces.mjs';

const dir = path.resolve(import.meta.dirname, '../site/made');

test('every piece names its maker and links to the original', () => {
  assert.equal(new Set(PIECES.map((p) => p.id)).size, PIECES.length, 'each id is used once');
  for (const p of PIECES) {
    for (const k of ['title', 'what', 'by', 'seeLabel']) assert.ok(p[k], `${p.id}: ${k}`);
    for (const k of ['who', 'see', ...(p.code ? ['code'] : [])]) assert.match(p[k], /^https:\/\//, `${p.id}: ${k}`);
  }
});

test('a picture is shown only with the address of its maker\'s yes', () => {
  const allowed = new Set();
  for (const { id, picture } of PIECES) {
    if (!picture) continue;
    assert.match(picture.yes || '', /^https:\/\//, `${id}: where the maker says yes`);
    assert.ok(picture.alt && picture.aspect, `${id}: alt and aspect`);
    for (const f of [picture.still, picture.clip].filter(Boolean)) { allowed.add(f); assert.ok(fs.existsSync(path.join(dir, 'media', f)), `${id}: ${f}`); }
  }
  assert.deepEqual(fs.readdirSync(path.join(dir, 'media')).filter((f) => !allowed.has(f)), [], 'no file in media without a piece that allows it');
});

test('the committed page is up to date (npm run made rebuilds it)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'made-'));
  execFileSync(process.execPath, [path.join(dir, 'build.mjs'), tmp], { env: { ...process.env, GITHUB_REPOSITORY: 'fournarin/claymation' } });
  assert.equal(fs.readFileSync(path.join(tmp, 'index.html'), 'utf8'), fs.readFileSync(path.join(dir, 'index.html'), 'utf8'));
  fs.rmSync(tmp, { recursive: true, force: true });
});
