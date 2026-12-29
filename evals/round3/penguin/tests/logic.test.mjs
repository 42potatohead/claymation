import { Game, autopilot, rng, ROW, LANE, LANES, FIRST, speedAt, DT } from '../logic.js';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('ok   ' + m); } else { fail++; console.log('FAIL ' + m); } };
const run = (seed, secs, pilot = true) => { const g = new Game(seed); let t = 0; while (t < secs && g.state !== 'over') { if (pilot) { const c = autopilot(g, t); if (c) g.input(c, t); } t += 1 / 12; g.step(t); } return g; };

// determinism
{ const a = run(5, 20), b = run(5, 20); ok(a.dist === b.dist && a.fish === b.fish && a.x === b.x, 'same seed gives the same run'); }
{ const a = new Game(1), b = new Game(2); a.row(40); b.row(40); ok(JSON.stringify(a.list) !== JSON.stringify(b.list), 'different seeds give different hills'); }
// rows stable regardless of ask order
{ const a = new Game(3), b = new Game(3); a.row(50); b.row(10); b.row(50); ok(JSON.stringify(a.list[50]) === JSON.stringify(b.list[50]), 'rows do not depend on the order asked'); }
// every hill solvable: the safe lane is free, moves at most one lane per row
{ let good = true; for (let s = 1; s <= 40; s++) { const g = new Game(s); let prev = 0; for (let i = 0; i < 400; i++) { const r = g.row(i); if (r.obs.some((o) => o.lane === r.safe) || Math.abs(r.safe - prev) > 1) good = false; prev = r.safe; } } ok(good, 'every seed has a free path of one lane a row (40 seeds x 400 rows)'); }
// no start collision: early rows empty
{ const g = new Game(1); ok([...Array(FIRST).keys()].every((i) => g.row(i).obs.length === 0), 'the first rows are empty'); }
// ready does not move; first input starts
{ const g = new Game(1); g.step(2); ok(g.dist === 0 && g.state === 'ready', 'waits at the top until the first press'); g.input('left', 2); ok(g.state === 'playing' && g.target === -1, 'a steer press starts the run'); }
// steering clamps and moves
{ const g = new Game(1); g.input('go', 0); for (let i = 0; i < 9; i++) g.input('left', 0); ok(g.target === -LANES, 'steering is clamped to the edge lane'); g.step(1); ok(Math.abs(g.x + LANES * LANE) < 1e-9, 'the penguin reaches the lane it was sent to'); }
// speed ramps and caps
ok(speedAt(0) < speedAt(30) && speedAt(1000) === speedAt(2000), 'speed ramps up then caps');
// collision ends the run
{ const g = new Game(1); g.row(30); const i = [...Array(60).keys()].find((k) => g.row(k).obs.length); const o = g.row(i).obs[0]; g.input('go', 0); g.target = o.lane; g.x = o.lane * LANE; let t = 0; while (g.state !== 'over' && t < 60) { t += 0.05; g.step(t); } ok(g.state === 'over' && ['tree', 'rock'].includes(g.cause), 'driving into an obstacle ends the run'); }
// fish collects once
{ const g = new Game(1); const i = [...Array(60).keys()].find((k) => g.row(k).fish != null); g.input('go', 0); g.dist = (i - 1) * ROW; g.target = g.row(i).fish; g.x = g.target * LANE; g.step(0.7); ok(g.fish >= 1 && g.taken.has(i), 'a fish in the lane is collected'); const f = g.fish; g.step(1.4); ok(g.fish >= f && g.taken.size === g.fish, 'each fish counts once'); }
// presses after the end are ignored
{ const g = new Game(1); g.state = 'over'; ok(g.input('left', 0) === false, 'no steering after the end'); }
// autopilot survives long on many seeds
{ let all = true, worst = 1e9; for (let s = 1; s <= 12; s++) { const g = run(s, 150); if (g.state === 'over') all = false; worst = Math.min(worst, g.playT); } ok(all, `autopilot survives 150 s on 12 seeds (worst ${worst.toFixed(0)} s)`); }
// a naive player that never steers dies
{ const g = run(2, 120, false); g.input('go', 0); let t = 0; const h = new Game(2); h.input('go', 0); while (t < 120 && h.state !== 'over') { t += 1 / 12; h.step(t); } ok(h.state === 'over', 'a player who never steers hits something'); }
// score
{ const g = run(4, 20); ok(g.score === Math.floor(g.dist) + g.fish * 10 && g.score > 0, 'score is distance plus ten a fish'); }
console.log(`${pass} passing, ${fail} failing`); process.exit(fail ? 1 : 0);
