import { advanceRun, startRun } from './beachCourse';

test('driftwood stops forward movement until the player jumps above it', () => {
  const run = startRun();
  run.elapsed = 1;
  run.z = 20.2;
  for (let frame = 0; frame < 30; frame++) advanceRun(run, 0.045, 0, false);
  expect(run.blocked).toBe('log');
  expect(run.z).toBeLessThan(20.44);
  for (let frame = 0; frame < 45; frame++) advanceRun(run, 1 / 60, 0, frame === 0);
  expect(run.z).toBeGreaterThan(21.57);
});

test('a tall rock blocks a jump and the player can steer around it', () => {
  const run = startRun();
  run.elapsed = 1;
  run.z = 25.8;
  for (let frame = 0; frame < 42; frame++) advanceRun(run, 1 / 60, 0, frame === 0);
  expect(run.z).toBeLessThan(25.92);
  for (let frame = 0; frame < 28; frame++) advanceRun(run, 1 / 60, 1, false);
  expect(run.z).toBeGreaterThan(26);
});

test('a traveler who ignores the obstacles is caught by the tide', () => {
  const run = startRun();
  for (let frame = 0; frame < 1200 && !run.outcome; frame++) advanceRun(run, 1 / 60, 0, false);
  expect(run.outcome).toBe('caught');
});

test('steering around the rocks and jumping the driftwood reaches high ground', () => {
  const run = startRun();
  for (let frame = 0; frame < 1200 && !run.outcome; frame++) {
    const target = run.z > 23 && run.z < 28 ? 3.6 : run.z > 41 && run.z < 46 ? -3.6 : 0;
    const direction = Math.abs(target - run.x) > 0.125 ? Math.sign(target - run.x) : 0;
    const jump = [21, 39, 56].some(log => run.z >= log - 2.3 && run.z <= log - 2);
    advanceRun(run, 1 / 60, direction, jump);
  }
  expect(run.outcome).toBe('escaped');
  expect(run.tide).toBeLessThan(run.z);
});
