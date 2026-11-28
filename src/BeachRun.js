import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import travelerArt from './assets/traveler.png';
import victoriaArt from './assets/victoria.png';
import stormArt from './assets/haven-storm.jpg';

import { advanceRun, course, finish, startRun } from './beachCourse';

export default function BeachRun({ role, onFinish, onExit }) {
  const mount = useRef(null);
  const finishRun = useRef(onFinish);
  finishRun.current = onFinish;
  const input = useRef({});
  const [round, setRound] = useState(0);
  const [distance, setDistance] = useState(0);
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
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x182034, 0.037);
    scene.add(new THREE.HemisphereLight(0xe3e8ff, 0x735639, 2.45));
    const light = new THREE.DirectionalLight(0xabc5ff, 2);
    light.position.set(-6, 13, 6);
    scene.add(light);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
    const loader = new THREE.TextureLoader();
    const textures = [stormArt, role ? victoriaArt : travelerArt].map(url => loader.load(url));
    textures.forEach(texture => { texture.colorSpace = THREE.SRGBColorSpace; });
    scene.background = textures[0];

    const sand = new THREE.MeshStandardMaterial({ color: 0x776181, roughness: 0.91 });
    const stone = new THREE.MeshStandardMaterial({ color: 0x303247, roughness: 0.85, flatShading: true });
    const wood = new THREE.MeshStandardMaterial({ color: 0x9c6748, roughness: 0.89 });
    const surf = new THREE.MeshStandardMaterial({ color: 0x233e68, emissive: 0x29456e, emissiveIntensity: 0.65, transparent: true, opacity: 0.78 });
    const foam = new THREE.MeshBasicMaterial({ color: 0x8bbbd4 });
    const beacon = new THREE.MeshBasicMaterial({ color: 0xffcb9e });
    const spriteMaterial = new THREE.SpriteMaterial({ map: textures[1], transparent: true, depthWrite: false, toneMapped: false });
    const cube = new THREE.BoxGeometry(1, 1, 1);
    const crag = new THREE.DodecahedronGeometry(1);
    function mesh(material, x, y, z, width, height, depth, geometry = cube) {
      const object = new THREE.Mesh(geometry, material);
      object.position.set(x, y, z);
      object.scale.set(width, height, depth);
      scene.add(object);
      return object;
    }
    mesh(sand, 0, -0.47, -34, 18, 0.9, 82);
    mesh(surf, -15, -0.2, -35, 21, 0.5, 84);
    mesh(foam, -5.92, 0.08, -35, 0.1, 0.035, 83);
    course.forEach(([x, z, width, height]) => {
      if (height < 0.6) {
        mesh(wood, x, 0.2, -z, width, 0.4, 0.64);
        for (const side of [-1, 1]) mesh(beacon, side * 5.6, 0.48, -z, 0.18, 0.23, 0.18);
      } else {
        mesh(stone, x, height * 0.43, -z, width * 0.52, height * 0.56, 0.68, crag).rotation.y = z;
      }
    });
    for (let i = 0; i < 22; i++) {
      const z = -i * 3.25;
      mesh(stone, 6.35 + Math.sin(i * 2.3) * 0.65, 0.2, z, 0.75, 0.55, 0.7, crag);
      mesh(beacon, 5.8, 0.04, z, 0.1, 0.07, 0.42);
    }
    mesh(stone, 0, 0.01, -finish - 2.5, 12, 0.1, 6);
    for (const x of [-2.8, 2.8]) {
      mesh(stone, x, 1.65, -finish, 0.62, 3.3, 0.66);
      mesh(beacon, x, 3.42, -finish, 0.65, 0.25, 0.65);
    }
    const wave = mesh(surf, 0, 0.095, 13, 12, 0.27, 24);
    const crest = mesh(foam, 0, 0.26, 1, 12, 0.17, 0.23);
    const player = new THREE.Sprite(spriteMaterial);
    player.scale.set(1.57, 2.36, 1);
    player.center.set(0.5, 0.04);
    scene.add(player);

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

    function run(now) {
      const dt = Math.min(0.045, (now - previous) / 1000);
      previous = now;
      const pressed = key => Boolean(keys[key] || input.current[key]);
      advanceRun(state, dt, Number(pressed('right')) - Number(pressed('left')), pressed('jump'));
      keys.jump = false;
      input.current.jump = false;
      const { x, y, z, tide, outcome } = state;
      wave.position.z = 12 - tide;
      crest.position.z = -tide;
      crest.position.y = 0.26 + Math.sin(now * 0.01) * 0.1;
      player.position.set(x, y + (y ? 0 : Math.sin(now * 0.019) * 0.035), -z);
      camera.position.set(x * 0.36, 5.15, -z + 6.8);
      camera.lookAt(x * 0.32, 1.25, -z - 5.3);
      renderer.render(scene, camera);
      const progress = Math.min(finish, Math.floor(z));
      if (progress !== shown) { shown = progress; setDistance(progress); }
      if (outcome === 'escaped') finishRun.current();
      else if (outcome === 'caught') setFailed('The tide caught you. Jump the marked logs and steer around the rocks.');
      else frame = requestAnimationFrame(run);
    }
    frame = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearKeys);
      clearKeys();
      [cube, crag, sand, stone, wood, surf, foam, beacon, spriteMaterial, ...textures].forEach(resource => resource.dispose());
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
        {failed ? <button className="primary" onClick={() => { setFailed(''); setDistance(0); setRound(value => value + 1); }}>Retry the run</button> :
          <button className="primary" onClick={onFinish}>Continue</button>}
      </section></div>}
    </main>
  );
}
