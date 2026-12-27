// A creature as a short string for a link: a version, one digit per part, the seed, then six bytes per finger
// press. The hash never reaches a server. The order of the lists in creature.js is part of the format: add to
// their ends, never reorder them.
const VERSION = '1';
const KEYS = ['body', 'eyes', 'top', 'mouth', 'legs', 'pattern'];
const BOX = [[-1, 1], [0, 1.8], [-1, 1]];        // where presses can be, for 8-bit positions
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function encode(r, { PARTS, COLORS }) {
  const parts = KEYS.map((k) => PARTS[k].indexOf(r[k]).toString(36)).join('') + Object.keys(COLORS).indexOf(r.colors).toString(36);
  const bytes = [];
  for (const { p, n, r: radius, d } of r.presses) {
    [p.x, p.y, p.z].forEach((v, i) => bytes.push(Math.round(clamp((v - BOX[i][0]) / (BOX[i][1] - BOX[i][0]), 0, 1) * 255)));
    // the direction as height and heading, which is plenty for a finger
    bytes.push(Math.round((n.y * 0.5 + 0.5) * 255), Math.round((Math.atan2(n.x, n.z) / (Math.PI * 2) + 0.5) * 255));
    bytes.push((Math.round(clamp(radius / 0.3, 0, 1) * 15) << 4) | Math.round(clamp(d / 0.18, 0, 1) * 15));
  }
  return [VERSION + parts, r.seed.toString(36), ...(bytes.length ? [b64(bytes)] : [])].join('.');
}

// Returns null for anything that is not a creature link, so a mangled one opens the default creature.
export function decode(text, { PARTS, COLORS, PRESSES }) {
  const m = /^1([0-9a-z]{7})\.([0-9a-z]{1,6})(?:\.([\w-]+))?$/.exec(text || '');
  if (!m) return null;
  const at = [...m[1]].map((c) => parseInt(c, 36)), r = { seed: parseInt(m[2], 36), presses: [] };
  for (const [i, k] of KEYS.entries()) { if (!(r[k] = PARTS[k][at[i]])) return null; }
  if (!(r.colors = Object.keys(COLORS)[at[6]])) return null;
  if (m[3]) {
    let bytes; try { bytes = unb64(m[3]); } catch { return null; }
    for (let i = 0; i + 6 <= bytes.length && r.presses.length < PRESSES; i += 6) {
      const [x, y, z] = [0, 1, 2].map((k) => BOX[k][0] + (bytes[i + k] / 255) * (BOX[k][1] - BOX[k][0]));
      const ny = bytes[i + 3] / 255 * 2 - 1, a = (bytes[i + 4] / 255 - 0.5) * Math.PI * 2, h = Math.sqrt(Math.max(0, 1 - ny * ny));
      r.presses.push({ p: { x, y, z }, n: { x: Math.sin(a) * h, y: ny, z: Math.cos(a) * h }, r: Math.max(0.06, (bytes[i + 5] >> 4) / 15 * 0.3), d: (bytes[i + 5] & 15) / 15 * 0.18 });
    }
  }
  return r;
}

// The creature in words, for a coding agent or a caption.
const SAY = {
  body: { pear: 'pear-shaped', egg: 'egg-shaped', bean: 'bean-shaped', gumdrop: 'gumdrop-shaped', loaf: 'squat, loaf-shaped' },
  eyes: { big: 'two big eyes', beads: 'two small bead eyes', one: 'one big eye', three: 'three mismatched eyes' },
  top: { sprout: 'a leaf sprout on its head', round: 'round ears', floppy: 'long floppy ears', horns: 'two little horns', stalks: 'two stalks with balls on the ends', none: '' },
  mouth: { smile: 'a smile', oh: 'a surprised little mouth', tooth: 'a crooked smile with one tooth', wobble: 'a wobbly mouth' },
  legs: { feet: 'stubby feet', arms: 'noodle arms and stubby feet', none: '' },
  pattern: { plain: '', belly: 'a belly patch', spots: 'pressed-on spots' },
  colors: { pea: 'pea green', bottle: 'bottle green', sky: 'sky blue', bone: 'bone white', liquorice: 'liquorice black', clay: 'terracotta', bubblegum: 'bubblegum pink' },
};
export function describe(r) {
  const has = ['eyes', 'top', 'mouth', 'pattern', 'legs'].map((k) => SAY[k][r[k]]).filter(Boolean);
  return `${r.body === 'egg' ? 'An' : 'A'} ${SAY.body[r.body]} ${SAY.colors[r.colors] ?? r.colors} clay creature with ${has.slice(0, -1).join(', ')} and ${has.at(-1)}`;
}

export function sceneCode(r) {
  const q = (v) => +v.toFixed(3), xyz = (v) => `{ x: ${q(v.x)}, y: ${q(v.y)}, z: ${q(v.z)} }`;
  const presses = r.presses.map((s) => `    { p: ${xyz(s.p)}, n: ${xyz(s.n)}, r: ${q(s.r)}, d: ${q(s.d)} },`).join('\n');
  return `// "${describe(r)}, on a paper backdrop. It looks around, blinks and hops. Loops."
import { creature } from 'claymation/creature';

export const { meta, build } = creature({
  body: '${r.body}', eyes: '${r.eyes}', top: '${r.top}', mouth: '${r.mouth}',
  legs: '${r.legs}', pattern: '${r.pattern}', colors: '${r.colors}', seed: ${r.seed},
  presses: [${presses ? `\n${presses}\n  ` : ''}],
});
`;
}
