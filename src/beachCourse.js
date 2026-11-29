export const finish = 62;
const radius = 0.3;
export const course = [
  [-2.5, 9, 2.1, 1.1], [2.2, 15, 2.1, 1.2], [0, 21, 12, 0.48],
  [0, 27, 3.5, 1.58], [-2.5, 33, 3.1, 1.15], [0, 39, 12, 0.48],
  [0, 45, 3.9, 1.58], [2.55, 51, 4.05, 1.2], [0, 56, 12, 0.48],
].map(([x, z, width, height]) => ({
  x, z, width, height, depth: height < 0.6 ? 0.54 : 1.58, log: height < 0.6,
}));

export function startRun() {
  return { elapsed: 0, x: 0, y: 0, z: 0, velocity: 0, vx: 0, pace: 0, blocked: '', tide: -5.7, outcome: '' };
}

function collider(x, z) {
  return course.find(item => Math.abs(x - item.x) < item.width / 2 + radius &&
    Math.abs(z - item.z) < item.depth / 2 + radius);
}

export function advanceRun(run, dt, steer, jump) {
  if (run.outcome || dt <= 0) return;
  const steps = Math.ceil(dt * 120);
  const step = dt / steps;
  for (let i = 0; i < steps && !run.outcome; i++) {
    run.elapsed += step;
    const activeTime = run.elapsed - 0.65;
    if (activeTime <= 0) continue;

    const ground = collider(run.x, run.z)?.height ?? 0;
    if (jump && Math.abs(run.y - ground) < 0.001 && run.velocity === 0) run.velocity = 7.6;
    jump = false;
    run.velocity -= 20 * step;
    run.y = Math.max(ground, run.y + run.velocity * step);
    if (run.y === ground && run.velocity < 0) run.velocity = 0;

    const target = steer * 7.5;
    run.vx += Math.max(-42 * step, Math.min(42 * step, target - run.vx));
    const x = Math.max(-5.25, Math.min(5.25, run.x + run.vx * step));
    const sideways = collider(x, run.z);
    if (!sideways || run.y >= sideways.height) run.x = x;
    else run.vx = 0;

    const z = run.z + 7.2 * step;
    const ahead = collider(run.x, z);
    run.blocked = ahead && run.y < ahead.height ? (ahead.log ? 'log' : 'rock') : '';
    run.pace = run.blocked ? 0 : 7.2;
    if (!run.blocked) run.z = z;
    run.tide = activeTime * 7.27 - 5.7;
    if (run.z >= finish) run.outcome = 'escaped';
    else if (run.tide >= run.z - 0.3) run.outcome = 'caught';
  }
}
