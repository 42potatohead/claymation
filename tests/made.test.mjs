// The page of things other people made: pictures stay with their makers unless they allow a copy, a piece taken
// down is gone everywhere, and the committed page matches what site/made/build.mjs makes from pieces.mjs.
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

test('a picture comes from its maker\'s own address, or is a copy they allow', () => {
  const allowed = new Set();
  for (const { id, picture: p } of PIECES) {
    if (!p) continue;
    assert.ok(p.alt && p.aspect, `${id}: alt and aspect`);
    for (const f of [p.still, p.clip].filter(Boolean)) {
      if (f.startsWith('https://')) continue;
      assert.match(p.yes || '', /^https:\/\//, `${id}: a copy needs the address of the maker's yes`);
      allowed.add(f); assert.ok(fs.existsSync(path.join(dir, 'media', f)), `${id}: ${f}`);
    }
  }
  assert.deepEqual(fs.readdirSync(path.join(dir, 'media')).filter((f) => !allowed.has(f)), [], 'no copy without a piece that allows it');
});

test('the front page and the README show only pieces that are on the list, so one that is taken down is gone everywhere', () => {
  const listed = new Set(PIECES.map((p) => p.see));
  const row = (file, from, to) => fs.readFileSync(path.join(dir, '../..', file), 'utf8').split(from)[1].split(to)[0];
  const front = [...row('site/index.html', '<section id="made">', '</section>').matchAll(/<li><a href="(https:[^"]+)"/g)];
  const readme = [...row('README.md', '## Look what people made', '\n## ').matchAll(/<a href="([^"]+)"><img/g)];
  assert.ok(front.length && readme.length);
  for (const [, href] of [...front, ...readme]) assert.ok(listed.has(href), href);
});

test('the committed page is up to date (npm run made rebuilds it)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'made-'));
  execFileSync(process.execPath, [path.join(dir, 'build.mjs'), tmp], { env: { ...process.env, GITHUB_REPOSITORY: 'fournarin/claymation' } });
  assert.equal(fs.readFileSync(path.join(tmp, 'index.html'), 'utf8'), fs.readFileSync(path.join(dir, 'index.html'), 'utf8'));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('the menu shows the star count when the site is published with one, and says just GitHub without', async () => {
  const { stars, short } = await import('../site/stars.mjs');
  assert.deepEqual([987, 1000, 1156, 9999, 12345].map(short), ['987', '1k', '1.1k', '9.9k', '12k']);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clay-stars-')), page = path.join(dir, 'index.html');
  try {
    const html = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'); fs.writeFileSync(page, html);
    for (const none of ['', 'null', undefined]) { assert.equal(stars(dir, none), 0); assert.equal(fs.readFileSync(page, 'utf8'), html); }
    assert.equal(stars(dir, '1156'), 1); assert.equal(fs.readFileSync(page, 'utf8').split('aria-label="1.1k stars"').length, 3, 'in the menu and in the card');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
