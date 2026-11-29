import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { advanceRun, finish, startRun } from './beachCourse';
import { createStormScene } from './stormScene';

export default function BeachRun({ role, onFinish, onExit }) {
  const mount = useRef(null);
  const finishRun = useRef(onFinish);
  finishRun.current = onFinish;
  const input = useRef({});
  const [round, setRound] = useState(0);
  const [loading, setLoading] = useState(true);
  const [distance, setDistance] = useState(0);
  const [danger, setDanger] = useState('');
  const [failed, setFailed] = useState('');
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setUnavailable(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    element.appendChild(renderer.domElement);
    const { scene, camera, update, ready, dispose } = createStormScene(role);
    let alive = true;
    let loaded = false;
    const start = () => {
      if (!alive || loaded) return;
      loaded = true;
      setLoading(false);
    };
    const wait = window.setTimeout(start, 8500);
    ready.then(() => { window.clearTimeout(wait); start(); });

    function resize() {
      renderer.setSize(element.clientWidth, element.clientHeight);
      camera.aspect = element.clientWidth / Math.max(1, element.clientHeight);
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    const controls = { a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', ' ': 'jump' };
    const keys = {};
    function keyDown(event) {
      const key = controls[event.key.toLowerCase()];
      if (!key || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input,textarea') ||
        (key === 'jump' && event.target.closest('button'))) return;
      event.preventDefault();
      if (!event.repeat || key !== 'jump') keys[key] = true;
    }
    function keyUp(event) { delete keys[controls[event.key.toLowerCase()]]; }
    function clearKeys() { Object.keys(keys).forEach(key => delete keys[key]); input.current = {}; }
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', clearKeys);
    let frame;
    let previous = performance.now();
    const state = startRun();
    let shown = -1;
    let lastDanger = '';

    function run(now) {
      const dt = Math.min(0.045, (now - previous) / 1000);
      previous = now;
      const pressed = key => Boolean(keys[key] || input.current[key]);
      if (loaded) advanceRun(state, dt, Number(pressed('right')) - Number(pressed('left')), pressed('jump'));
      keys.jump = false;
      input.current.jump = false;
      const { z, outcome, tide, blocked } = state;
      update(state, dt);
      renderer.render(scene, camera);
      const progress = Math.min(finish, Math.floor(z));
      if (progress !== shown) { shown = progress; setDistance(progress); }
      const warning = blocked === 'log' ? 'Driftwood ahead. Jump!' : blocked === 'rock' ? 'Rock ahead. Steer around it.' :
        z - tide < 3 ? 'The wave is closing in!' : '';
      if (warning !== lastDanger) {
        lastDanger = warning;
        setDanger(warning);
      }
      if (outcome === 'escaped') finishRun.current();
      else if (outcome === 'caught') setFailed('The tide caught you. Jump the marked logs and steer around the rocks.');
      else frame = requestAnimationFrame(run);
    }
    frame = requestAnimationFrame(run);
    return () => {
      alive = false;
      window.clearTimeout(wait);
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearKeys);
      clearKeys();
      dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [role, round]);

  function steer(event, key) {
    event.currentTarget.setPointerCapture(event.pointerId);
    input.current[key] = true;
  }

  return (
    <main className="game storm-run" aria-label="Escape the tide">
      <div ref={mount} className="world" />
      <button className="quiet beach-exit" onClick={onExit}>← Title</button>
      <section className="storm-objective">
        <p className="eyebrow">THE SHATTERING</p>
        <h1>Run from the tide</h1>
        <p>Steer around rocks. Jump over driftwood marked by two lights.</p>
        {loading && !unavailable && <p role="status">Loading your character...</p>}
        {danger && <p className="storm-warning" role="status">{danger}</p>}
        <progress max={finish} value={distance} aria-label="Distance to high ground" />
      </section>
      {!failed && !unavailable && <div className="storm-controls">
        {[['Left', 'left'], ['Right', 'right']].map(([label, key]) => <button key={key} onPointerDown={event => steer(event, key)}
          onPointerUp={() => { input.current[key] = false; }} onLostPointerCapture={() => { input.current[key] = false; }}>{label}</button>)}
        <button className="primary" onClick={() => { input.current.jump = true; }}>Jump</button>
        <p>A / D or arrows · Space to jump</p>
      </div>}
      {(failed || unavailable) && <div className="overlay"><section className="dialog" role="dialog" aria-modal="true" aria-label="Storm checkpoint">
        <h2>{failed ? 'Back to the shore' : 'The storm'}</h2>
        <p>{failed || 'WebGL is unavailable on this device. Continue to the crossing.'}</p>
        {failed ? <button className="primary" onClick={() => { setFailed(''); setDanger(''); setDistance(0); setRound(value => value + 1); }}>Retry the run</button> :
          <button className="primary" onClick={onFinish}>Continue</button>}
      </section></div>}
    </main>
  );
}
