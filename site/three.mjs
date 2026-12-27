// Run by site/build.mjs on the finished pages. In the repo they load three.js from a CDN, so that a folder somebody
// copies out of it works on its own. The site serves its own copy: when the CDN was slow or did not answer, the page
// stood there with its words and no clay. The folder is named after the version, so its files never go stale.
import fs from 'node:fs';
import path from 'node:path';
import { needs } from './fresh.mjs';

export function ownThree(repo, out, release) {
  const from = path.join(repo, 'skills/claymation/node_modules/three'), version = '0.162.0';
  const found = fs.existsSync(from) ? JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')).version : 'none';
  if (found !== version) throw new Error(`the site needs three ${version} and found ${found}: run npm run setup first`);
  const files = fs.readdirSync(out, { recursive: true }).map(String), read = (f) => fs.readFileSync(path.join(out, f), 'utf8');

  // Three itself, the addons the site's code names, and what those import from each other.
  const take = new Set(['build/three.module.min.js', 'LICENSE']);
  const follow = (f) => {
    if (take.has(f)) return;
    take.add(f);
    for (const [, to] of fs.readFileSync(path.join(from, f), 'utf8').matchAll(/from\s*'(\.[^']+)'/g)) follow(path.posix.join(path.posix.dirname(f), to));
  };
  for (const f of files.filter((f) => /\.(js|html)$/.test(f))) for (const [, addon] of read(f).matchAll(/'three\/addons\/([\w/.-]+\.js)'/g)) follow(`examples/jsm/${addon}`);
  for (const f of take) fs.cpSync(path.join(from, f), path.join(out, `three-${version}`, f));

  for (const page of files.filter((f) => f.endsWith('.html'))) {
    const near = path.relative(path.dirname(page), `three-${version}`).split(path.sep).join('/');
    fs.writeFileSync(path.join(out, page), read(page).replaceAll(`https://cdn.jsdelivr.net/npm/three@${version}/`, `${near.startsWith('.') ? near : `./${near}`}/`));
  }
  // The worker that sculpts for the page has no import map to look three.js up in, so it gets copies that name it by
  // address, in a folder named after the release.
  const base = `worker${release.replace('?v=', '-')}`;
  for (const f of new Set(['draw/sculptor.js', 'scenes/lily-pond.js', 'scenes/balloon-hill.js', 'scenes/clay-letters.js'].flatMap((f) => [...needs(out, f)]))) {
    const to = path.join(out, base, f); fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, read(f).replaceAll("from 'three'", `from '../../three-${version}/build/three.module.min.js'`));
  }
}
