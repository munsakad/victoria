import { advanceRun, startRun } from './beachCourse';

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
