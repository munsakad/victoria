import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import travelerArt from './assets/traveler.png';
import victoriaArt from './assets/victoria.png';
import echoesArt from './assets/echoes-landscape.jpg';
import silenceArt from './assets/silence-landscape.jpg';
import stoneArt from './assets/trail-stone.jpg';
import redbudArt from './assets/redbud.png';
import hemlockArt from './assets/hemlock.png';

const fragments = [[-5, 2], [5, -3], [-3, -10]];
const gate = [0, -18];
export const CROSSINGS = 5;
const bridgeStart = -21.4;
const bridgeSpacing = 3.8;
const dock = step => bridgeStart - step * bridgeSpacing;
const stoneZ = step => dock(step) - bridgeSpacing * 0.5;
const laneX = lane => (lane - 1) * 2.15;
const laneAt = x => THREE.MathUtils.clamp(Math.round(x / 2.15) + 1, 0, 2);
const lanternSites = [[[-4, 1], [-3.4, -8]], [[4, 1], [3.4, -8]]];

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
    scene.fog = new THREE.FogExp2(sky, 0.031);
    const camera = new THREE.PerspectiveCamera(53, 1, 0.1, 130);
    scene.add(new THREE.HemisphereLight(warm ? 0xffd6e5 : 0xd8e4ff, 0x645566, 2.9));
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
    const path = mat(warm ? 0xd1a7a7 : 0xa0afc0);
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

    const textures = new Set();
    const loader = new THREE.TextureLoader();
    function texture(source) {
      const map = loader.load(source);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      textures.add(map);
      return map;
    }

    const background = texture(warm ? echoesArt : silenceArt);
    const backdrop = new THREE.MeshBasicMaterial({ map: background, fog: false, transparent: true, depthWrite: false });
    backdrop.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.a *= smoothstep(0.28, 0.47, vMapUv.y);');
    };
    const scenery = mesh(new THREE.PlaneGeometry(168, 94.5), backdrop, 0, 19, -67);
    scenery.renderOrder = -10;
    const stoneMap = texture(stoneArt);
    const groundMap = texture(stoneArt);
    groundMap.wrapS = groundMap.wrapT = THREE.RepeatWrapping;
    groundMap.repeat.set(32, 30);
    ground.map = groundMap;
    ground.color.set(warm ? 0xc68b9e : 0x9aacca);
    for (const material of [path, dark, stone]) {
      material.map = stoneMap;
      material.roughness = 0.93;
    }

    if (reunion) {
      box(ground, 0, -0.55, -8, 130, 1, 130);
    } else {
      box(ground, 0, -0.55, 10, 130, 1, 63.5);
      box(ground, 0, -0.55, dock(CROSSINGS) - 12, 130, 1, 25);
    }
    let seed = 64;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const jewel = new THREE.IcosahedronGeometry(1, 0);
    const tuft = new THREE.ConeGeometry(0.3, 0.65, 3);
    const treeTexture = texture(warm ? redbudArt : hemlockArt);
    const treeMaterial = new THREE.SpriteMaterial({
      map: treeTexture, color: warm ? 0xba9cae : 0x8799ba,
      alphaTest: 0.35, fog: true, toneMapped: false,
    });
    materials.add(treeMaterial);
    function tree(x, z, height) {
      const sprite = new THREE.Sprite(treeMaterial);
      sprite.center.set(0.5, 0.055);
      sprite.position.set(x, 0, z);
      sprite.scale.set(height * (warm ? 0.96 : 0.67), height, 1);
      scene.add(sprite);
    }
    for (let i = 0; i < (reunion ? 37 : 43); i++) {
      const z = 11 - i * 0.76;
      const slab = box(i % 3 ? path : stone, Math.sin(i * 0.13) * 0.55, -0.02, z, 1.7 + rand(), 0.11, 0.65);
      slab.rotation.y = (rand() - 0.5) * 0.3;
    }
    for (let i = 0; i < 98; i++) {
      const x = (i % 2 ? -1 : 1) * (2.3 + rand() * 24);
      const z = rand() * 31 - 19;
      if (fragments.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 1.6)) continue;
      if (i % 3 === 0 && Math.abs(x) > (warm ? 7.4 : 8.5)) {
        tree(x, z, 4.4 + rand() * 7);
      } else if (!warm && i % 4 === 0) {
        const pillar = box(stone, x, 1, z, 0.7, 2.4 + rand() * 2, 0.8);
        pillar.rotation.z = (rand() - 0.5) * 0.52;
      } else {
        const plant = mesh(tuft, i % 2 ? leaf : grass, x, 0.13, z);
        plant.rotation.z = rand() - 0.5;
        if (warm) mesh(jewel, blush, x, 0.43, z).scale.setScalar(0.13);
      }
    }
    if (!reunion) {
      for (let i = 0; i < 16; i++) {
        tree((i % 2 ? 1 : -1) * (4.8 + rand() * 23), dock(CROSSINGS) - 2 - rand() * 15, 5.2 + rand() * 6);
      }
    }
    const points = new Float32Array(310 * 3);
    for (let i = 0; i < points.length; i += 3) {
      points[i] = rand() * 95 - 47.5;
      points[i + 1] = rand() * 34 + 0.3;
      points[i + 2] = rand() * -58 + 9;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const starMaterial = new THREE.PointsMaterial({ color: accent, size: 0.075, transparent: true, opacity: 0.53 });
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
    const gateGroup = new THREE.Group();
    scene.add(gateGroup);
    const lanterns = [];
    let lanternBeam;
    let lighthouse;
    if (reunion) {
      lanternSites.forEach((sites, owner) => sites.forEach(([x, z], index) => {
        mesh(new THREE.CylinderGeometry(0.49, 0.6, 0.18, 10), stone, x, 0.08, z);
        box(stone, x, 0.54, z, 0.2, 1.04, 0.21);
        const lamp = mesh(new THREE.OctahedronGeometry(0.28), dark, x, 1.21, z);
        lanterns.push({ lamp, owner, index, x, z });
      }));
      lanternBeam = mesh(new THREE.CylinderGeometry(0.045, 0.3, 4.6, 12, 1, true), beacon, 0, 3.3, 0);
      box(stone, 0, 1.3, -18, 5, 2.65, 3.6);
      const roof = mesh(new THREE.ConeGeometry(3.7, 2, 4), dark, 0, 3.5, -18);
      roof.rotation.y = Math.PI / 4;
      box(bark, 0, 0.95, -16.15, 0.95, 1.9, 0.1);
      for (const x of [-1.55, 1.55]) box(gold, x, 1.46, -16.15, 0.69, 0.82, 0.1);
      const lamp = new THREE.PointLight(0xff8caf, 20, 14);
      lamp.position.set(0, 2, -14);
      scene.add(lamp);
      mesh(new THREE.CylinderGeometry(0.85, 1.42, 8, 12), stone, 5.5, 4, -24);
      lighthouse = mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.95, 12), dark, 5.5, 8.35, -24);
      mesh(new THREE.ConeGeometry(1.12, 1.05, 12), dark, 5.5, 9.25, -24);
    } else {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) box(stone, side * 1.25, i * 0.65 + 0.33, gate[1], 0.7, 0.62, 0.95, gateGroup);
        box(glow, side * 1.25, 2.1, gate[1] + 0.49, 0.08, 0.75, 0.04, gateGroup);
      }
      for (let i = 0; i <= 8; i++) {
        const a = i * Math.PI / 8;
        const rock = box(stone, Math.cos(a) * 1.23, 3.05 + Math.sin(a) * 1.2, gate[1], 0.65, 0.55, 0.96, gateGroup);
        rock.rotation.z = a - Math.PI / 2;
      }
      const veil = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
      mesh(new THREE.PlaneGeometry(2.0, 3.5), veil, 0, 1.75, gate[1], gateGroup);
      mesh(jewel, glow, 0, 2.85, gate[1] + 0.22, gateGroup).scale.setScalar(0.27);
    }

    const bridgeTiles = [];
    let water = null;
    const tileMaterial = mat(warm ? 0xae8090 : 0x8b9ba9, { map: stoneMap, emissive: accent, emissiveIntensity: 0.05 });
    const visitedMaterial = mat(warm ? 0xffb2ba : 0xaadde9, { map: stoneMap, emissive: accent, emissiveIntensity: 0.14 });
    const slipMaterial = mat(0x7f4a53, { map: stoneMap, emissive: 0xa73047, emissiveIntensity: 0.2 });
    materials.add(tileMaterial);
    materials.add(visitedMaterial);
    materials.add(slipMaterial);
    if (!reunion) {
      const riverWidth = bridgeSpacing * CROSSINGS;
      const rippleArt = document.createElement('canvas');
      rippleArt.width = rippleArt.height = 256;
      const brush = rippleArt.getContext('2d');
      brush.fillStyle = '#a1a1a1';
      brush.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 155; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const length = 4 + rand() * 36;
        brush.strokeStyle = i % 2 ? '#d0d0d070' : '#52525270';
        brush.beginPath();
        brush.moveTo(x, y);
        brush.quadraticCurveTo(x + length / 2, y + 2.5, x + length, y);
        brush.stroke();
      }
      const ripples = new THREE.CanvasTexture(rippleArt);
      ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping;
      ripples.repeat.set(17, 5);
      textures.add(ripples);
      const surface = new THREE.MeshStandardMaterial({
        color: warm ? 0x412e46 : 0x163848, emissive: warm ? 0x4c2939 : 0x193449,
        emissiveIntensity: 0.42, roughness: 0.38, metalness: 0.32, map: ripples, bumpMap: ripples, bumpScale: 0.035,
      });
      water = box(surface, 0, -0.57, bridgeStart - riverWidth / 2, 130, 0.16, riverWidth + 0.8);
      for (let step = 0; step <= CROSSINGS; step++) {
        box(stone, 0, -0.2, dock(step), 6.1, 0.39, 1.16);
        for (const side of [-1, 1]) {
          box(stone, side * 3.04, 0.19, dock(step), 0.26, 0.76, 0.25);
          box(gold, side * 3.04, 0.6, dock(step), 0.2, 0.18, 0.2);
        }
        if (step === CROSSINGS) break;
        bridgeTiles.push([0, 1, 2].map(lane => {
          const tile = box(tileMaterial, laneX(lane), -0.18, stoneZ(step), 1.62, 0.34, 1.38);
          tile.userData.lane = lane;
          return tile;
        }));
      }
    }

    function traveler(which) {
      const group = new THREE.Group();
      scene.add(group);
      const material = new THREE.SpriteMaterial({
        map: texture(which ? victoriaArt : travelerArt), transparent: true, depthWrite: false, fog: true, toneMapped: false,
      });
      materials.add(material);
      const sprite = new THREE.Sprite(material);
      sprite.center.set(0.5, 0.05);
      sprite.scale.set(1.57, 2.36, 1);
      group.add(sprite);
      const shadow = mesh(new THREE.CircleGeometry(0.48, 20),
        new THREE.MeshBasicMaterial({ color: 0x09090e, opacity: 0.47, transparent: true, depthWrite: false }), 0, 0.015, 0, group);
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.y = 0.6;
      return { group, sprite };
    }
    const avatar = traveler(role);
    avatar.group.position.set(role === 1 ? 0.8 : -0.8, 0, 6);
    const initialProgress = latest.current.bridgeProgress;
    let onBridge = !reunion && initialProgress > 0;
    if (onBridge) avatar.group.position.set(0, 0, dock(initialProgress));
    let animation = null;
    let handledAttempt = null;
    let alignment = null;
    let lastLane = -1;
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
      if (onBridge) {
        if (latest.current.attempt || latest.current.bridgeProgress >= CROSSINGS) return;
        const tiles = bridgeTiles[latest.current.bridgeProgress] || [];
        const selected = ray.intersectObjects(tiles)[0];
        const ground = ray.ray.intersectPlane(floor, new THREE.Vector3());
        if (selected || ground) alignment = laneX(selected ? selected.object.userData.lane : laneAt(ground.x));
        return;
      }
      const target = lanterns.find(item => item.owner === role && item.index === latest.current.lights?.[role]);
      const targets = target ? [target.lamp] : crystals;
      const selected = targets.find(crystal => {
        if (!crystal.visible) return false;
        const screen = crystal.position.clone().project(camera);
        return screen.z < 1 && Math.hypot((screen.x - pointer.x) * bounds.width, (screen.y - pointer.y) * bounds.height) < 104;
      });
      const point = selected ? selected.position.clone().setY(0) :
        ray.ray.intersectPlane(floor, new THREE.Vector3());
      if (!point) return;
      point.x = THREE.MathUtils.clamp(point.x, -12, 12);
      point.z = THREE.MathUtils.clamp(point.z, reunion ? -15.65 : -20.55, 10);
      destination = point;
    }
    renderer.domElement.addEventListener('pointerdown', walkTo);
    const directions = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd', w: 'w', a: 'a', s: 's', d: 'd' };
    function press(event) {
      if (event.target.closest('input,textarea,[contenteditable]') || event.altKey || event.ctrlKey || event.metaKey || latest.current.paused) return;
      if (event.code === 'Space' && onBridge && latest.current.bridgeProgress < CROSSINGS) {
        event.preventDefault();
        if (!event.repeat && alignment === null) latest.current.onPick(laneAt(avatar.group.position.x));
        return;
      }
      const key = directions[event.key.toLowerCase()];
      if (!key) return;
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
      const { onCollect, onNear, onPosition, remotePosition, touch, paused, bridgeProgress,
        unlocked, attempt, onFinished } = latest.current;
      const held = key => !paused && !onBridge && Boolean(keyboard[key] || touch.current[key]);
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
        pos.z = THREE.MathUtils.clamp(pos.z + dz * speed, reunion ? -15.65 : -20.55, 10);

      }
      avatar.sprite.position.y = moving ? Math.sin(now * 0.013) * 0.045 : 0;
      if (!reunion && unlocked && !onBridge && pos.z < -19.15 && Math.abs(pos.x) < 2.5) {
        onBridge = true;
        destination = null;
        pos.set(0, 0, dock(bridgeProgress));
      }
      gateGroup.visible = !onBridge;
      if (onBridge && !paused && !attempt && bridgeProgress < CROSSINGS) {
        const sideways = Number(Boolean(keyboard.d || touch.current.d)) - Number(Boolean(keyboard.a || touch.current.a));
        if (sideways) {
          alignment = null;
          pos.x = THREE.MathUtils.clamp(pos.x + sideways * 5.6 * delta, -2.72, 2.72);
        } else if (alignment !== null) {
          const difference = alignment - pos.x;
          pos.x += Math.sign(difference) * Math.min(Math.abs(difference), delta * 8);
          if (Math.abs(alignment - pos.x) < 0.02) alignment = null;
        }
        const lane = laneAt(pos.x);
        if (lane !== lastLane) {
          lastLane = lane;
          latest.current.onAim(lane);
        }
      }
      if (onBridge && attempt && attempt !== handledAttempt) {
        handledAttempt = attempt;
        alignment = null;
        animation = { start: now, attempt, origin: pos.x };
      }
      if (animation) {
        const selection = animation.attempt;
        const t = Math.min(1, (now - animation.start) / 950);
        const first = t < 0.5;
        const progress = first ? t * 2 : (t - 0.5) * 2;
        const travel = first ? progress : 1 - progress;
        pos.x = first ? THREE.MathUtils.lerp(animation.origin, laneX(selection.lane), progress) :
          THREE.MathUtils.lerp(laneX(selection.lane), selection.safe ? 0 : animation.origin, progress);
        pos.z = selection.safe ? dock(selection.step) - bridgeSpacing * t :
          dock(selection.step) - bridgeSpacing * 0.5 * travel;
        pos.y = Math.sin(progress * Math.PI) * (first || selection.safe ? 0.66 : -0.46);
        const tile = bridgeTiles[selection.step][selection.lane];
        tile.position.y = !selection.safe && !first ? -0.18 - 0.8 * Math.sin(progress * Math.PI) : -0.18;
        tile.material = selection.safe ? visitedMaterial : slipMaterial;
        if (t >= 1) {
          tile.material = selection.safe ? visitedMaterial : tileMaterial;
          animation = null;
          onFinished(selection);
        }
      }
      if (water) {
        water.material.emissiveIntensity = 0.42 + Math.sin(now * 0.0012) * 0.075;
        water.position.y = -0.57 + Math.sin(now * 0.0021) * 0.03;
        water.material.map.offset.x = now * 0.000065;
      }
      crystals.forEach((crystal, i) => {
        crystal.visible = i >= collected;
        crystal.position.y = 0.85 + Math.sin(now * 0.003 + i) * 0.18;
        crystal.rotation.y += delta * 1.9;
      });
      if (collected < crystals.length && pos.distanceTo(new THREE.Vector3(fragments[collected][0], 0, fragments[collected][1])) < 1.05) {
        collected++;
        onCollect(collected);
      }
      if (crystalBeam) {
        crystalBeam.visible = collected < fragments.length;
        if (crystalBeam.visible) crystalBeam.position.set(fragments[collected][0], 3.2, fragments[collected][1]);
      }
      const lightCount = latest.current.lights || [0, 0];
      const target = lanterns.find(item => item.owner === role && item.index === lightCount[role]);
      if (reunion) {
        for (const { lamp, owner, index } of lanterns) {
          lamp.material = lightCount[owner] > index ? gold : target?.lamp === lamp ? glow : dark;
        }
        lanternBeam.visible = Boolean(target);
        if (target) lanternBeam.position.set(target.x, 3.3, target.z);
        lighthouse.material = latest.current.allLights ? glow : dark;
      }
      const nearLantern = target && Math.hypot(pos.x - target.x, pos.z - target.z) < 1.55;
      const next = reunion ? (nearLantern ? 'lantern' : Math.hypot(pos.x, pos.z + 15.5) < 2.4 ? 'home' : '') :
        (onBridge ? 'bridge' : Math.hypot(pos.x, pos.z - gate[1]) < 2.4 ? 'gate' : '');
      if (next !== nearby) { nearby = next; onNear(next); }
      if (reunion) onPosition(pos.x, pos.z);
      if (companion && online && remotePosition.current) {
        const { x, z } = remotePosition.current;
        companion.group.visible = true;
        companion.group.position.lerp(new THREE.Vector3(x, 0, z), Math.min(1, delta * 13));
      }
      stars.rotation.y = Math.sin(now * 0.00017) * 0.035;
      const cameraX = onBridge ? pos.x * 0.22 : pos.x;
      camera.position.set(cameraX, onBridge ? 5.35 : 4.55, pos.z + 6.7);
      camera.lookAt(cameraX, onBridge ? 0.2 : 1.45, pos.z - (onBridge ? 4.4 : 3.9));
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
      textures.forEach(map => map.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [role, reunion, online]);

  return <div className="world" ref={container} aria-label="3D world">
    {unavailable && <p role="alert" className="webgl-error">Enable WebGL in your browser to explore Haven.</p>}
  </div>;
}


