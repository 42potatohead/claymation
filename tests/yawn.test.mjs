import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTS, alive } from '../skills/claymation/assets/lib/clayalive.js';

function stubDoodle() {
  const poses = [];
  return {
    poses,
    height: 1,
    width: 1,
    legs: [],
    arms: 1,
    pose(p) {
      poses.push(p);
    },
  };
}

test('ACTS.yawn is a slow yawn with eyes shut and mouth open that ends at rest', () => {
  assert.ok(Array.isArray(ACTS.yawn));
  assert.ok(ACTS.yawn.length > ACTS.stretch.length * 2, `yawn (${ACTS.yawn.length}) should be much slower than stretch (${ACTS.stretch.length})`);
  assert.deepEqual(ACTS.yawn.at(-1), {});

  let maxOhRun = 0;
  let run = 0;
  for (const row of ACTS.yawn) {
    if (row.mouth === 'oh' && row.shut === 1) {
      run += 1;
      maxOhRun = Math.max(maxOhRun, run);
    } else {
      run = 0;
    }
  }
  assert.ok(maxOhRun >= 8, `expected a held wide yawn of at least 8 frames, got ${maxOhRun}`);

  const d = stubDoodle();
  const life = alive(d, { seed: 3, calm: true });
  life.play('yawn');
  assert.equal(life.busy, true);
  for (let i = 0; i < ACTS.yawn.length; i++) life.step();
  assert.equal(life.busy, false);
  assert.equal(d.poses.length, ACTS.yawn.length);
});

test('alive() includes yawn in its idle rotation', () => {
  const d = stubDoodle();
  const life = alive(d, { seed: 1 });
  let maxOhRun = 0;
  let run = 0;
  for (let i = 0; i < 6000; i++) {
    life.step();
    const p = d.poses.at(-1);
    if (p.mouth === 'oh' && p.shut === 1) {
      run += 1;
      maxOhRun = Math.max(maxOhRun, run);
    } else {
      run = 0;
    }
  }
  assert.ok(maxOhRun >= 8, `expected idle rotation to trigger yawn, longest oh+shut run was ${maxOhRun}`);
});
