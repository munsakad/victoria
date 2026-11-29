import * as THREE from 'three';
import sandArt from './assets/trail-stone.jpg';
import { course, finish } from './beachCourse';

export function createStormScene(role) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x283246);
  scene.fog = new THREE.FogExp2(0x283246, 0.032);
  const light = new THREE.DirectionalLight(0xc3d9ff, 2.0);
  light.position.set(-6, 13, -8);
  scene.add(light, new THREE.HemisphereLight(0xbed5fa, 0x65524e, 1.6));
  const camera = new THREE.PerspectiveCamera(63, 1, 0.1, 120);
  const materials = new Set();
  const geometries = new Set();
  const texture = new THREE.TextureLoader().load(sandArt);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(13, 27);
  function material(params) {
    const value = new THREE.MeshStandardMaterial(params);
    materials.add(value);
    return value;
  }
  const sand = material({ color: 0x9d8e83, map: texture, roughness: 0.81 });
  const rock = material({ color: 0x565d69, flatShading: true });
  const bark = material({ color: 0x684739, roughness: 0.94 });
  const sea = material({ color: 0x1b455b, emissive: 0x124451, emissiveIntensity: 0.42, roughness: 0.31, metalness: 0.25, side: THREE.DoubleSide });
  const flood = material({ color: 0x295a6d, emissive: 0x214b5e, emissiveIntensity: 0.55, roughness: 0.3, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const lantern = material({ color: 0xffd6a8, emissive: 0xff8e36, emissiveIntensity: 2.1 });
  const cube = new THREE.BoxGeometry();
  const crag = new THREE.DodecahedronGeometry();
  const logGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  function mesh(surface, geometry, x, y, z, sx, sy, sz, parent = scene) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    parent.add(object);
    return object;
  }
  function box(surface, x, y, z, sx, sy, sz, parent) {
    return mesh(surface, cube, x, y, z, sx, sy, sz, parent);
  }

  mesh(sand, new THREE.PlaneGeometry(18, 96), 0, 0, -33, 1, 1, 1).rotation.x = -Math.PI / 2;
  course.forEach(({ x, z, width, height, depth, log }) => {
    if (log) {
      mesh(bark, logGeometry, x, height / 2, -z, height, width, depth).rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        box(rock, side * 5.65, 0.27, -z, 0.16, 0.54, 0.16);
        box(lantern, side * 5.65, 0.59, -z, 0.21, 0.18, 0.21);
      }
    } else {
      // The rendered rock and its collision box use the same footprint.
      const obstacle = box(rock, x, height / 2, -z, width, height, depth);
      const geometry = obstacle.geometry.clone();
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) > 0) position.setXYZ(i, position.getX(i) * 0.87, 0.5, position.getZ(i) * 0.89);
      }
      geometry.computeVertexNormals();
      obstacle.geometry = geometry;
      geometries.add(geometry);
    }
  });
  for (let i = 0; i < 36; i++) {
    const z = 5 - i * 2.7;
    const size = 0.75 + Math.sin(i * 2.15) ** 2 * 1.8;
    mesh(rock, crag, 6.1 + size * 0.55, size * 0.27, z, size, size * 0.55, size * 0.8).rotation.y = i * 1.6;
  }
  box(rock, 0, 0, -finish - 3, 12, 0.12, 8);
  for (const x of [-2.8, 2.8]) {
    box(rock, x, 1.65, -finish, 0.62, 3.3, 0.66);
    box(lantern, x, 3.48, -finish, 0.58, 0.42, 0.58);
    const guide = new THREE.PointLight(0xffb16b, 26, 8);
    guide.position.set(x, 2.9, -finish + 0.35);
    scene.add(guide);
  }

  const oceanGeometry = new THREE.PlaneGeometry(32, 100, 24, 68).rotateX(-Math.PI / 2);
  const ocean = mesh(sea, oceanGeometry, -21.5, -0.24, -32, 1, 1, 1);
  const washGeometry = new THREE.PlaneGeometry(12.2, 15, 36, 14).rotateX(-Math.PI / 2).translate(0, 0, 7.5);
  const wash = mesh(flood, washGeometry, 0, 0, 0, 1, 1, 1);
  wash.name = 'Storm surge';
  const crestGeometry = new THREE.BufferGeometry();
  const crestPoints = new Float32Array(37 * 3);
  crestGeometry.setAttribute('position', new THREE.BufferAttribute(crestPoints, 3));
  const foam = new THREE.LineBasicMaterial({ color: 0xacdceb, transparent: true, opacity: 0.9 });
  const crest = new THREE.Line(crestGeometry, foam);
  crest.frustumCulled = false;
  scene.add(crest);
  geometries.add(crestGeometry);
  materials.add(foam);

  const rainGeometry = new THREE.BufferGeometry();
  const rainCount = 460;
  const rainPoints = new Float32Array(rainCount * 6);
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPoints, 3));
  const rainMaterial = new THREE.LineBasicMaterial({ color: 0xa6c6e8, transparent: true, opacity: 0.38 });
  const rain = new THREE.LineSegments(rainGeometry, rainMaterial);
  rain.frustumCulled = false;
  scene.add(rain);
  materials.add(rainMaterial);
  geometries.add(rainGeometry);

  const player = new THREE.Group();
  scene.add(player);
  const jacket = material({ color: role ? 0x9c445d : 0x435986, roughness: 0.91 });
  const pants = material({ color: 0x202735 });
  const boots = material({ color: 0x171d26 });
  const skin = material({ color: role ? 0x9a694f : 0x70452d });
  const hair = material({ color: role ? 0x261c22 : 0x211b20 });
  const sphere = new THREE.SphereGeometry(1, 12, 9);
  const body = new THREE.Group();
  player.add(body);
  mesh(jacket, sphere, 0, 1.14, 0, 0.32, 0.41, 0.19, body);
  mesh(skin, sphere, 0, 1.7, -0.018, 0.16, 0.21, 0.16, body);
  mesh(hair, sphere, 0, role ? 1.64 : 1.78, 0.08, 0.174, role ? 0.27 : 0.15, 0.14, body);
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.31, 1.39, 0);
    body.add(arm);
    mesh(jacket, sphere, side * 0.07, -0.23, 0, 0.09, 0.29, 0.087, arm);
    mesh(skin, sphere, side * 0.08, -0.5, 0, 0.065, 0.084, 0.062, arm);
    arms.push(arm);
    const leg = new THREE.Group();
    leg.position.set(side * 0.13, 0.85, 0);
    body.add(leg);
    mesh(pants, sphere, 0, -0.32, 0, 0.105, 0.38, 0.11, leg);
    mesh(boots, sphere, 0, -0.73, -0.06, 0.105, 0.10, 0.17, leg);
    legs.push(leg);
  }
  const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x10121b, transparent: true, opacity: 0.5, depthWrite: false });
  materials.add(shadowMaterial);
  const shadow = mesh(shadowMaterial, new THREE.CircleGeometry(1, 24), 0, 0.025, 0, 0.48, 0.37, 1);
  shadow.rotation.x = -Math.PI / 2;

  const float = (i, salt) => ((Math.sin(i * 37.41 + salt) * 15731.743) % 1 + 1) % 1;
  const drops = Array.from({ length: rainCount }, (_, i) => [
    float(i, 0), 0.7 + float(i, 2) * 0.4, (float(i, 7.1) - 0.5) * 31, 7 - float(i, 13.7) * 37,
  ]);
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let stride = 0;
  let cameraX = 0;
  let cameraZ = 0;

  function update(run, dt) {
    const { x, y, z, tide, vx, pace, elapsed, blocked } = run;
    stride += pace * dt * 1.8;
    const pump = y > 0.03 ? 0.28 : Math.sin(stride) * (pace ? 0.68 : 0.1);
    player.position.set(x, y, -z);
    player.rotation.y = THREE.MathUtils.lerp(player.rotation.y, -vx * 0.045, 0.18);
    body.position.y = pace && y < 0.02 ? Math.abs(Math.sin(stride)) * 0.048 : 0;
    body.rotation.x = blocked ? -0.2 : 0.14;
    legs[0].rotation.x = pump;
    legs[1].rotation.x = -pump;
    arms[0].rotation.x = -pump;
    arms[1].rotation.x = pump;
    shadow.position.set(x, 0.025, -z);
    shadowMaterial.opacity = 0.5 / (1 + y * 2);

    const oceanVertices = ocean.geometry.attributes.position;
    for (let i = 0; i < oceanVertices.count; i++) {
      const px = oceanVertices.getX(i);
      const pz = oceanVertices.getZ(i);
      oceanVertices.setY(i, Math.sin(px * 0.71 + pz * 0.28 - elapsed * 3.4) * 0.28 +
        Math.cos(pz * 0.84 + elapsed * 2.8) * 0.15);
    }
    oceanVertices.needsUpdate = true;
    ocean.geometry.computeVertexNormals();

    wash.position.z = -tide;
    const vertices = wash.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const px = vertices.getX(i);
      const depth = vertices.getZ(i);
      const ridge = Math.exp(-Math.pow((depth - 0.9) * 0.83, 2));
      vertices.setY(i, 0.13 + ridge * (1.05 + Math.sin(px * 1.1 + elapsed * 4) * 0.26) +
        Math.sin(depth * 2.4 - elapsed * 5 + px * 0.45) * 0.1);
    }
    vertices.needsUpdate = true;
    wash.geometry.computeVertexNormals();
    for (let i = 0; i < crestPoints.length; i += 3) {
      const px = i / 3 / 36 * 12.2 - 6.1;
      crestPoints[i] = px;
      crestPoints[i + 1] = 1.21 + Math.sin(px * 1.1 + elapsed * 4) * 0.27;
      crestPoints[i + 2] = -tide + 0.9;
    }
    crestGeometry.attributes.position.needsUpdate = true;

    for (let i = 0; i < rainCount; i++) {
      const offset = i * 6;
      const [start, speed, baseX, baseZ] = drops[i];
      const level = ((start - elapsed * speed) % 1 + 1) % 1 * 17;
      const px = baseX + level * 0.24;
      const pz = baseZ - z;
      rainPoints[offset] = px;
      rainPoints[offset + 1] = level;
      rainPoints[offset + 2] = pz;
      rainPoints[offset + 3] = px + 0.15;
      rainPoints[offset + 4] = level + 0.58;
      rainPoints[offset + 5] = pz + 0.06;
    }
    rainGeometry.attributes.position.needsUpdate = true;
    if (!reduceMotion) light.intensity = 2 + Math.max(0, 1 - Math.abs(elapsed % 7.1 - 4.8) * 5) * 1.45;
    const smoothing = 1 - Math.exp(-6 * dt);
    cameraX += (x * 0.44 - cameraX) * smoothing;
    cameraZ += (z - cameraZ) * smoothing;
    camera.position.set(cameraX - 2.4, 6.55, -cameraZ + 11.6);
    camera.lookAt(cameraX + 0.7, 0.68, -cameraZ - 3.4);
  }

  return { scene, camera, update, dispose() {
    texture.dispose();
    materials.forEach(value => value.dispose());
    geometries.forEach(value => value.dispose());
  } };
}
