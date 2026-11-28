export const finish = 62;
export const course = [
  [-2.5, 9, 2.1, 1.1], [2.2, 15, 2.1, 1.2], [0, 21, 12, 0.45],
  [0, 27, 3.5, 1.58], [-2.5, 33, 3.1, 1.15], [0, 39, 12, 0.48],
  [0, 45, 3.9, 1.58], [2.55, 51, 4.05, 1.2], [0, 56, 12, 0.48],
];

export function startRun() {
  return { elapsed: 0, x: 0, y: 0, z: 0, velocity: 0, slowed: 0, nearest: 0, tide: -6.4, outcome: '' };
}

export function advanceRun(run, dt, steer, jump) {
  if (run.outcome) return;
  run.elapsed += dt;
  const activeTime = run.elapsed - 0.65;
  if (activeTime <= 0) return;

  run.x = Math.max(-5.25, Math.min(5.25, run.x + steer * 7.5 * dt));
  if (jump && run.y === 0) run.velocity = 7.6;
  if (run.y > 0 || run.velocity > 0) {
    run.y = Math.max(0, run.y + run.velocity * dt);
    run.velocity = run.y > 0 ? run.velocity - 20 * dt : 0;
  }
  run.slowed = Math.max(0, run.slowed - dt);
  run.z += (run.slowed ? 2.6 : 7.2) * dt;
  const obstacle = course[run.nearest];
  if (obstacle && run.z >= obstacle[1] - 0.15) {
    run.nearest++;
    if (Math.abs(run.x - obstacle[0]) < obstacle[2] / 2 + 0.28 && run.y < obstacle[3]) run.slowed = 0.88;
  }
  run.tide = activeTime * 6.9 - 6.4;
  if (run.z >= finish) run.outcome = 'escaped';
  else if (run.tide >= run.z - 0.4) run.outcome = 'caught';
}
