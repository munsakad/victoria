import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const fragments = [[-5, 2], [5, -3], [-3, -10]];
const gate = [0, -18];

export default function World(props) {
  const container = useRef(null);
  const latest = useRef(props);
  const [unavailable, setUnavailable] = useState(false);
  latest.current = props;
  const { role, reunion, online } = props;

  useEffect(() => {
    const element = container.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setUnavailable(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const warm = reunion || role === 1;
    const sky = warm ? (reunion ? 0x41213d : 0x271629) : 0x111c34;
    const accent = warm ? 0xff92b8 : 0x8dd8ff;
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.FogExp2(sky, 0.035);
    const camera = new THREE.PerspectiveCamera(53, 1, 0.1, 130);
    scene.add(new THREE.HemisphereLight(warm ? 0xffc4e1 : 0xd8e4ff, 0x332234, 2.25));
    const moonlight = new THREE.DirectionalLight(accent, 2);
    moonlight.position.set(-12, 18, -18);
    scene.add(moonlight);

    const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra });
    const stone = mat(warm ? 0x68435f : 0x49566d);
    const dark = mat(warm ? 0x3c2336 : 0x293149);
    const gold = mat(0xeb94c3, { emissive: 0xb64d82, emissiveIntensity: 0.7 });
    const glow = mat(accent, { emissive: accent, emissiveIntensity: 1.8 });
    const ground = mat(warm ? 0x412a41 : 0x243648);
    const grass = mat(warm ? 0x5d3a58 : 0x354b60);
    const path = mat(warm ? 0x8e6477 : 0x62748c);
    const leaf = mat(warm ? 0x9d507d : 0x304660);
    const blush = mat(warm ? 0xda729a : 0x526d87);
    const bark = mat(warm ? 0x462633 : 0x33354a);
    const geometries = new Set();
    const materials = new Set([stone, dark, gold, glow, ground, grass, path, leaf, blush, bark]);
    function mesh(geometry, material, x, y, z, parent = scene) {
      geometries.add(geometry);
      materials.add(material);
      const object = new THREE.Mesh(geometry, material);
      object.position.set(x, y, z);
      parent.add(object);
      return object;
    }
    const cube = new THREE.BoxGeometry(1, 1, 1);
    function box(material, x, y, z, w, h, d, parent) {
      const object = mesh(cube, material, x, y, z, parent);
      object.scale.set(w, h, d);
      return object;
    }

    box(ground, 0, -0.55, -8, 130, 1, 130);
    let seed = 64;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const jewel = new THREE.IcosahedronGeometry(1, 0);
    const tuft = new THREE.ConeGeometry(0.3, 0.65, 3);
    const trunk = new THREE.CylinderGeometry(0.16, 0.35, 1, 6);
    for (let i = 0; i < 50; i++) {
      const z = 11 - i * 0.76;
      const slab = box(i % 3 ? path : stone, Math.sin(i * 0.13) * 0.55, -0.02, z, 1.7 + rand(), 0.11, 0.65);
      slab.rotation.y = (rand() - 0.5) * 0.3;
    }
    for (let i = 0; i < 98; i++) {
      const x = (i % 2 ? -1 : 1) * (2.3 + rand() * 24);
      const z = rand() * 45 - 31;
      if (fragments.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 1.6)) continue;
      if (i % 3 === 0 && Math.abs(x) > (warm ? 8 : 9)) {
        const height = 2.2 + rand() * 3;
        const stem = mesh(trunk, bark, x, height / 2, z);
        stem.scale.y = height;
        for (let j = 0; j < 5; j++) {
          const crown = mesh(jewel, j % 2 ? blush : leaf, x, height, z);
          crown.position.set(x + (rand() - 0.5) * 2.1, height + rand() * 1.3, z + (rand() - 0.5) * 2.1);
          crown.scale.set(1.35, 1.15, 1.35).multiplyScalar(0.7 + rand());
          crown.rotation.y = rand() * 6;
        }
      } else if (!warm && i % 4 === 0) {
        const pillar = box(stone, x, 1, z, 0.7, 2.4 + rand() * 2, 0.8);
        pillar.rotation.z = (rand() - 0.5) * 0.52;
      } else {
        const plant = mesh(tuft, i % 2 ? leaf : grass, x, 0.13, z);
        plant.rotation.z = rand() - 0.5;
        if (warm) mesh(jewel, blush, x, 0.43, z).scale.setScalar(0.13);
      }
    }
    for (let i = 0; i < 15; i++) {
      const mountain = mesh(jewel, dark, i * 8 - 56, -1, -52 - rand() * 20);
      mountain.scale.set(10 + rand() * 8, 11 + rand() * 13, 10);
      mountain.rotation.y = rand() * 6;
    }
    const moon = mesh(new THREE.SphereGeometry(4.4, 28, 16),
      new THREE.MeshBasicMaterial({ color: warm ? 0xffb4cd : 0xbdd9f5, fog: false }), -16, 16, -47);
    moon.name = 'Moon';
    const points = new Float32Array(310 * 3);
    for (let i = 0; i < points.length; i += 3) {
      points[i] = rand() * 95 - 47.5;
      points[i + 1] = rand() * 34 + 0.3;
      points[i + 2] = rand() * -58 + 9;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const starMaterial = new THREE.PointsMaterial({ color: accent, size: 0.12, transparent: true, opacity: 0.7 });
    const stars = new THREE.Points(starGeometry, starMaterial);
    geometries.add(starGeometry);
    materials.add(starMaterial);
    scene.add(stars);

    const crystals = reunion ? [] : fragments.map(([x, z]) => {
      mesh(new THREE.CylinderGeometry(0.52, 0.64, 0.2, 7), stone, x, 0.1, z);
      return mesh(new THREE.OctahedronGeometry(0.37), glow, x, 0.85, z);
    });
    const beacon = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.13, depthWrite: false });
    const crystalBeam = reunion ? null : mesh(new THREE.CylinderGeometry(0.055, 0.39, 5, 8, 1, true), beacon, 0, 3.2, 0);
    if (reunion) {
      box(stone, 0, 1.3, -18, 5, 2.65, 3.6);
      const roof = mesh(new THREE.ConeGeometry(3.7, 2, 4), dark, 0, 3.5, -18);
      roof.rotation.y = Math.PI / 4;
      box(bark, 0, 0.95, -16.15, 0.95, 1.9, 0.1);
      for (const x of [-1.55, 1.55]) box(gold, x, 1.46, -16.15, 0.69, 0.82, 0.1);
      const lamp = new THREE.PointLight(0xff8caf, 20, 14);
      lamp.position.set(0, 2, -14);
      scene.add(lamp);
    } else {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) box(stone, side * 1.25, i * 0.65 + 0.33, gate[1], 0.7, 0.62, 0.95);
        box(glow, side * 1.25, 2.1, gate[1] + 0.49, 0.08, 0.75, 0.04);
      }
      for (let i = 0; i <= 8; i++) {
        const a = i * Math.PI / 8;
        const rock = box(stone, Math.cos(a) * 1.23, 3.05 + Math.sin(a) * 1.2, gate[1], 0.65, 0.55, 0.96);
        rock.rotation.z = a - Math.PI / 2;
      }
      const veil = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
      mesh(new THREE.PlaneGeometry(2.0, 3.5), veil, 0, 1.75, gate[1]);
      mesh(jewel, glow, 0, 2.85, gate[1] + 0.22).scale.setScalar(0.27);
    }

    function traveler(which) {
      const group = new THREE.Group();
      scene.add(group);
      const cloak = mat(which ? 0xb65383 : 0x3a688c);
      const trim = mat(which ? 0xffafca : 0x8fe0ff, { emissive: which ? 0xd74a90 : 0x319cca, emissiveIntensity: 0.48 });
      mesh(new THREE.CylinderGeometry(0.24, 0.5, 0.98, 7), cloak, 0, 0.64, 0, group);
      mesh(new THREE.IcosahedronGeometry(0.31, 1), cloak, 0, 1.28, 0, group);
      mesh(new THREE.CylinderGeometry(0.25, 0.29, 0.13, 8), trim, 0, 1.01, 0, group);
      const legs = [-0.17, 0.17].map(x => box(dark, x, 0.15, 0, 0.13, 0.31, 0.14, group));
      return { group, legs };
    }
    const avatar = traveler(role);
    avatar.group.position.set(role === 1 ? 0.8 : -0.8, 0, 6);
    const companion = reunion ? traveler(1 - role) : null;
    if (companion) {
      companion.group.position.set(role === 1 ? -0.8 : 0.8, 0, 6);
      companion.group.visible = !online;
    }

    const keyboard = {};
    const pointer = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let destination = null;
    function walkTo(event) {
      if (latest.current.paused || event.button !== 0) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1,
        1 - (event.clientY - bounds.top) / bounds.height * 2);
      ray.setFromCamera(pointer, camera);
      const selected = ray.intersectObjects(crystals.filter(crystal => crystal.visible))[0];
      const point = selected ? selected.object.position.clone().setY(0) :
        ray.ray.intersectPlane(floor, new THREE.Vector3());
      if (!point) return;
      point.x = THREE.MathUtils.clamp(point.x, -12, 12);
      point.z = THREE.MathUtils.clamp(point.z, reunion ? -15.65 : -20.2, 10);
      destination = point;
    }
    renderer.domElement.addEventListener('pointerdown', walkTo);
    const directions = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd', w: 'w', a: 'a', s: 's', d: 'd' };
    function press(event) {
      const key = directions[event.key.toLowerCase()];
      if (!key || event.target.closest('input,textarea,[contenteditable]') || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      keyboard[key] = true;
    }
    function release(event) { delete keyboard[directions[event.key.toLowerCase()]]; }
    function blur() { Object.keys(keyboard).forEach(key => delete keyboard[key]); }
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', blur);
    function resize() {
      renderer.setSize(element.clientWidth, element.clientHeight);
      camera.aspect = element.clientWidth / Math.max(1, element.clientHeight);
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();

    let frame;
    let previous = performance.now();
    let collected = latest.current.progress;
    let nearby = '';
    function render(now) {
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const { onCollect, onNear, onPosition, remotePosition, touch, paused } = latest.current;
      const held = key => !paused && Boolean(keyboard[key] || touch.current[key]);
      let dx = Number(held('d')) - Number(held('a'));
      let dz = Number(held('s')) - Number(held('w'));
      const pos = avatar.group.position;
      if (dx || dz || paused) destination = null;
      if (destination && pos.distanceTo(destination) < 0.12) destination = null;
      if (destination) {
        dx = destination.x - pos.x;
        dz = destination.z - pos.z;
      }
      const moving = dx || dz;
      if (moving) {
        const speed = destination ? Math.min(1, 5.5 * delta / Math.hypot(dx, dz)) :
          5.5 * delta / Math.hypot(dx, dz);
        pos.x = THREE.MathUtils.clamp(pos.x + dx * speed, -12, 12);
        pos.z = THREE.MathUtils.clamp(pos.z + dz * speed, reunion ? -15.65 : -20.2, 10);
        avatar.group.rotation.y = Math.atan2(-dx, -dz);
      }
      const stride = moving ? Math.sin(now * 0.014) * 0.55 : 0;
      avatar.legs[0].rotation.x = stride;
      avatar.legs[1].rotation.x = -stride;
      crystals.forEach((crystal, i) => {
        crystal.visible = i >= collected;
        crystal.position.y = 0.85 + Math.sin(now * 0.003 + i) * 0.18;
        crystal.rotation.y += delta * 1.9;
      });
      if (collected < crystals.length && pos.distanceTo(new THREE.Vector3(fragments[collected][0], 0, fragments[collected][1])) < 0.85) {
        collected++;
        onCollect(collected);
      }
      if (crystalBeam) {
        crystalBeam.visible = collected < fragments.length;
        if (crystalBeam.visible) crystalBeam.position.set(fragments[collected][0], 3.2, fragments[collected][1]);
      }
      const next = reunion ? (Math.hypot(pos.x, pos.z + 15.5) < 2.4 ? 'home' : '') :
        (Math.hypot(pos.x, pos.z - gate[1]) < 2.4 ? 'gate' : '');
      if (next !== nearby) { nearby = next; onNear(next); }
      if (reunion) onPosition(pos.x, pos.z);
      if (companion && online && remotePosition.current) {
        const { x, z } = remotePosition.current;
        companion.group.visible = true;
        companion.group.position.lerp(new THREE.Vector3(x, 0, z), Math.min(1, delta * 13));
      }
      stars.rotation.y = Math.sin(now * 0.00017) * 0.035;
      camera.position.set(pos.x, 4.7, pos.z + 6.6);
      camera.lookAt(pos.x, 0.75, pos.z - 3.0);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', blur);
      renderer.domElement.removeEventListener('pointerdown', walkTo);
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [role, reunion, online]);

  return <div className="world" ref={container} aria-label="3D world">
    {unavailable && <p role="alert" className="webgl-error">Enable WebGL in your browser to explore Haven.</p>}
  </div>;
}


