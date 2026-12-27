// Puts the whole site together in one folder, the way GitHub Pages serves it: the skill's assets (so the pages run
// the files the skill ships), the gallery and everything in site/. The Pages workflow and local previews both use it.
//   npm run setup && node site/build.mjs _site && npx serve _site
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fresh } from './fresh.mjs';
import { ownThree } from './three.mjs';

const repo = path.resolve(import.meta.dirname, '..'), out = path.resolve(process.argv[2] || '_site');
if (out === repo || repo.startsWith(out + path.sep)) throw new Error('give a folder of its own to build into');
const copy = (from, to) => fs.cpSync(path.join(repo, from), path.join(out, to), { recursive: true });
fs.mkdirSync(out, { recursive: true });
copy('skills/claymation/assets', '.');
copy('gallery', 'gallery');
copy('site/index.html', 'index.html'); copy('site/webpage.js', 'webpage.js');
for (const d of ['draw', 'playground', 'showcase']) copy(`site/${d}`, d);
for (const f of fs.readdirSync(path.join(out, 'showcase'))) if (f.endsWith('.mjs')) fs.rmSync(path.join(out, 'showcase', f));
execFileSync(process.execPath, [path.join(repo, 'site/share.mjs'), out], { stdio: 'inherit' });
ownThree(repo, out, fresh(out));
