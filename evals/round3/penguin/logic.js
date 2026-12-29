// Penguin Slide, the rules. Plain JavaScript, no three.js. The penguin belly-slides down an endless hill;
// distance runs down the hill (dist, in world units), steering is sideways across five lanes.
// Rows of trees and rocks come at it every ROW units, with fish to scoop up. Hit an obstacle and the run ends.
export const ROW = 2.6;          // distance between rows
export const LANE = 1.1;         // width of a lane
export const LANES = 2;          // lanes run -2..2
export const FIRST = 4;          // rows before this one are empty
export const HIT_Z = 0.55;       // an obstacle hits within this distance down the hill
export const HIT_X = 0.62;       // ... and this far across
export const LATSPEED = 8;       // sideways speed, units per second
export const DT = 1 / 60;        // fixed rules step
export const speedAt = (pt) => Math.min(4.6 + 0.07 * pt, 8.2);

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Game {
  constructor(seed = 1) { this.seed = seed; this.list = []; this.r = rng(seed * 7919 + 13); this.safeLane = 0; this.reset(); }

  // Row i: { i, obs: [{lane, kind}], fish: lane | null, safe }. Built in order from the seed. The safe lane
  // moves by at most one lane a row and is never blocked, so every pond of rows can be run.
  row(i) {
    while (this.list.length <= i) {
      const n = this.list.length, r = this.r;
      if (n < FIRST) { this.list.push({ i: n, obs: [], fish: n >= 2 && n % 2 === 0 ? 0 : null, safe: 0 }); continue; }
      const level = Math.min((n - FIRST) / 60, 1);
      const step = r() < 0.55 ? 0 : (r() < 0.5 ? -1 : 1);
      this.safeLane = Math.max(-LANES, Math.min(LANES, this.safeLane + step));
      const obs = [];
      if (r() < 0.82) for (let l = -LANES; l <= LANES; l++) if (l !== this.safeLane && r() < 0.22 + 0.3 * level) obs.push({ lane: l, kind: r() < 0.6 ? 'tree' : 'rock' });
      let fish = null;
      if (r() < 0.42) { const l = Math.max(-LANES, Math.min(LANES, this.safeLane + (r() < 0.6 ? 0 : r() < 0.5 ? -1 : 1))); if (!obs.some((o) => o.lane === l)) fish = l; }
      this.list.push({ i: n, obs, fish, safe: this.safeLane });
    }
    return this.list[i];
  }

  reset() {
    this.state = 'ready';            // ready -> playing -> over
    this.dist = 0; this.x = 0; this.target = 0; this.playT = 0; this.simT = 0; this.t = 0;
    this.fish = 0; this.taken = new Set(); this.cause = null; this.overAt = null; this.vx = 0;
  }

  get speed() { return this.state === 'playing' ? speedAt(this.playT) : 0; }
  get score() { return Math.floor(this.dist) + this.fish * 10; }
  get lane() { return this.target; }

  // 'left' | 'right' steer one lane; 'go' starts without steering. Presses always count (the target moves on).
  input(cmd, t) {
    if (this.state === 'over') return false;
    if (cmd === 'left') this.target = Math.max(-LANES, this.target - 1);
    else if (cmd === 'right') this.target = Math.min(LANES, this.target + 1);
    else if (cmd !== 'go') return false;
    if (this.state === 'ready') { this.state = 'playing'; this.simT = t; }
    return true;
  }

  step(t) {
    this.t = t;
    if (this.state === 'ready') { this.simT = t; return; }
    while (this.state === 'playing' && this.simT + DT <= t + 1e-9) this.#sim();
    if (this.state === 'over' && this.overAt == null) this.overAt = t;
  }

  #sim() {
    this.simT += DT; this.playT += DT;
    this.dist += speedAt(this.playT) * DT;
    const tx = this.target * LANE, d = tx - this.x, m = LATSPEED * DT;
    const nx = Math.abs(d) <= m ? tx : this.x + Math.sign(d) * m;
    this.vx = (nx - this.x) / DT; this.x = nx;
    const near = Math.round(this.dist / ROW);
    for (let i = near - 1; i <= near + 1; i++) {
      if (i < FIRST - 2) continue;
      const row = this.row(i), dz = Math.abs(this.dist - i * ROW);
      if (dz < HIT_Z) for (const o of row.obs) if (Math.abs(this.x - o.lane * LANE) < HIT_X) { this.state = 'over'; this.cause = o.kind; this.overAt = this.simT; this.vx = 0; return; }
      if (row.fish != null && !this.taken.has(i) && dz < 0.7 && Math.abs(this.x - row.fish * LANE) < 0.7) { this.taken.add(i); this.fish++; this.lastFishAt = this.simT; }
    }
  }

  // For drawing: world x, distance, sideways lean from the sideways speed, and how long since it ended.
  pose(t) {
    return { x: this.x, dist: this.dist, lean: this.vx / LATSPEED, speed: this.speed, over: this.state === 'over', since: this.overAt != null ? Math.max(0, t - this.overAt) : 0, fishSince: this.lastFishAt != null ? t - this.lastFishAt : 9 };
  }
}

// A look-ahead player for the demo render and the attract screen: a small search over the next rows, one lane
// move a row, preferring the lane with fish and the fewest sideways moves.
export function autopilot(game, t) {
  if (game.state === 'over') return null;
  if (game.state === 'ready') return 'go';
  const first = Math.max(FIRST - 2, Math.ceil((game.dist - HIT_Z * 0.5) / ROW)), H = 6;
  const L = 2 * LANES + 1;
  const val = (i, l) => { const row = game.row(i); if (row.obs.some((o) => o.lane === l)) return -1e9; return row.fish === l ? 1 : 0; };
  let best = Array.from({ length: L }, () => 0);
  const choice = [];
  for (let k = H - 1; k >= 0; k--) {
    const nb = best.slice(), pick = [];
    for (let a = 0; a < L; a++) {
      let bv = -Infinity, bb = a;
      for (const b of [a, a - 1, a + 1]) if (b >= 0 && b < L) { const v = val(first + k, b - LANES) + (k + 1 < H ? best[b] : 0) - (b !== a ? 0.01 : 0); if (v > bv) { bv = v; bb = b; } }
      nb[a] = bv; pick[a] = bb;
    }
    best = nb; choice[k] = pick;
  }
  // choice[0][a] = best lane for row `first` starting from lane a
  const cur = game.target + LANES, goal = choice[0][cur] - LANES;
  if (goal < game.target) return 'left';
  if (goal > game.target) return 'right';
  return null;
}
