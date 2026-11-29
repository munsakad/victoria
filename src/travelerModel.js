import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import travelerModel from './assets/traveler-model.glb';
import victoriaModel from './assets/victoria-model.glb';
import travelerArt from './assets/traveler.png';
import victoriaArt from './assets/victoria.png';

const models = [travelerModel, victoriaModel];
const portraits = [travelerArt, victoriaArt];
const modelCache = new Map();
const portraitCache = new Map();
const loader = new GLTFLoader();

export function preloadTraveler(role) {
  if (!modelCache.has(role)) {
    modelCache.set(role, loader.loadAsync(models[role]).catch(error => {
      modelCache.delete(role);
      throw error;
    }));
  }
  return modelCache.get(role);
}

export function createTraveler(role) {
  const group = new THREE.Group();
  const posture = new THREE.Group();
  group.add(posture);
  let retired = false;
  let model;
  let mixer;
  let walk;
  let idle;
  let current;
  let jumpBones = [];
  const skeletons = new Set();
  if (!portraitCache.has(role)) {
    const texture = new THREE.TextureLoader().load(portraits[role]);
    texture.colorSpace = THREE.SRGBColorSpace;
    portraitCache.set(role, texture);
  }
  const fallbackMaterial = new THREE.SpriteMaterial({ map: portraitCache.get(role), depthWrite: false, transparent: true, toneMapped: false });
  const fallback = new THREE.Sprite(fallbackMaterial);
  fallback.center.set(0.5, 0.04);
  fallback.scale.set(1.4, 2.1, 1);
  group.add(fallback);

  const ready = preloadTraveler(role).then(({ scene, animations }) => {
    if (retired) return;
    model = clone(scene);
    model.traverse(object => {
      if (object.name.startsWith('Shoes')) object.visible = false;
      if (object.isSkinnedMesh) {
        skeletons.add(object.skeleton);
        object.frustumCulled = false;
        object.castShadow = true;
      }
    });
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const scale = (role ? 1.72 : 1.83) / Math.max(0.01, bounds.max.y - bounds.min.y);
    model.position.y = -bounds.min.y * scale;
    model.scale.setScalar(scale);
    model.rotateY(Math.PI);
    posture.add(model);
    mixer = new THREE.AnimationMixer(model);
    const action = name => mixer.clipAction(animations.find(clip => clip.name === name));
    idle = action('Idle');
    walk = action('Walk');
    current = idle.play();
    jumpBones = ['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'].map((name, i) => ({
      bone: model.getObjectByName('mixamorig' + name),
      angle: [-0.45, -0.68, 0.72, 0.95][i],
      animatedPose: null,
    }));
    fallback.visible = false;
  }).catch(() => {});
  const previous = new THREE.Vector3();
  let initialized = false;
  function update(dt, { speed, airborne = false, lean = 0, face = true } = {}) {
    const position = group.position;
    const dx = position.x - previous.x;
    const dz = position.z - previous.z;
    const distance = Math.hypot(dx, dz);
    const moving = initialized && distance < 3 && distance > 0.001;
    const velocity = speed ?? (moving ? distance / Math.max(dt, 0.001) : 0);
    if (face && moving) {
      const desired = Math.atan2(-dx, -dz);
      const difference = Math.atan2(Math.sin(desired - group.rotation.y), Math.cos(desired - group.rotation.y));
      group.rotation.y += difference * (1 - Math.exp(-12 * dt));
    }
    previous.copy(position);
    initialized = true;
    posture.rotation.x = THREE.MathUtils.lerp(posture.rotation.x, lean, 1 - Math.exp(-10 * dt));
    if (!mixer) return;
    const next = velocity > 0.15 && !airborne ? walk : idle;
    if (next !== current) {
      current.fadeOut(0.12);
      next.reset().fadeIn(0.12).play();
      current = next;
    }
    walk.setEffectiveTimeScale(THREE.MathUtils.clamp(velocity / 2.65, 0.65, 2.5));
    for (const limb of jumpBones) {
      if (limb.animatedPose) {
        limb.bone.quaternion.copy(limb.animatedPose);
        limb.animatedPose = null;
      }
    }
    mixer.update(dt);
    if (airborne) for (const limb of jumpBones) {
      if (!limb.bone) continue;
      limb.animatedPose = limb.bone.quaternion.clone();
      limb.bone.rotateX(limb.angle);
    }
  }

  return { group, ready, update, dispose() {
    retired = true;
    mixer?.stopAllAction();
    if (model) mixer?.uncacheRoot(model);
    skeletons.forEach(skeleton => skeleton.dispose());
    fallbackMaterial.dispose();
  } };
}
