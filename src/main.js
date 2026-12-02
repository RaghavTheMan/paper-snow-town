import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { installWorldTaste } from './world-taste-hook.js';
import { heightAt, laneXAt } from './terrain.js';
import { makeRenderer, makeSkyAndLight, makePostProcessing } from './skyAndLight.js';
import { makeTerrain } from './terrain.js';
import { makePondAndBridge } from './water.js';
import { makeTrees } from './trees.js';
import { makeTown } from './town.js';
import { makeProps } from './props.js';
import { makeLife } from './life.js';
import { WinterAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const hideHud = params.get('hud') === '0';
const hudEl = document.getElementById('hud');
if (hideHud && hudEl) hudEl.classList.add('hidden');

const app = document.getElementById('app');
const renderer = makeRenderer(app);
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.25, 420);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 2.5;
controls.maxDistance = 65;

// Build systems in world-taste order:
// terrain -> sky & light -> water -> trees -> town -> props -> life -> audio
makeTerrain(scene);
const { cloudMeshes } = makeSkyAndLight(scene, renderer);
const { composer, bloomPass, smaaPass } = makePostProcessing(renderer, scene, camera);
makePondAndBridge(scene);
const { animatedTrees } = makeTrees(scene);
const { chimneys, bakerySign } = makeTown(scene);
makeProps(scene);

const world = {
  timeScale: 1.0,
  tourActive: false,
  tourTime: 0,
  activeCam: 'hero',
};

const life = makeLife(scene, { chimneys, animatedTrees, bakerySign });
const audio = new WinterAudio();

// Fixed cameras computed cleanly relative to terrain heightAt(x, z)
const camY = (x, z, offset) => heightAt(x, z) + offset;

const cameras = {
  // Hero: ground-level view down the snowy lane past picket fence, red mailbox & lamp
  // toward warm glowing cottages, bakery, bell-chapel spire, curled smoke, and low morning sun.
  hero: {
    position: [laneXAt(17.5) + 0.45, camY(laneXAt(17.5) + 0.45, 17.5, 1.85), 17.5],
    target: [-0.8, camY(-0.8, -5.0, 2.2), -5.0],
    fov: 48,
  },
  // Wide: hillside overlook framing full paper village bowl, frozen pond & bridge, and distant ridges + sky.
  wide: {
    position: [-9.5, camY(-9.5, 22.5, 7.2), 22.5],
    target: [2.5, camY(2.5, -2.0, 2.2), -2.0],
    fov: 46,
  },
  // Ground: eye-level close shot beside ForegroundCottage porch, snow-capped picket fence, sled & glowing window.
  ground: {
    position: [-0.2, camY(-0.2, 14.2, 1.55), 14.2],
    target: [-5.2, camY(-5.2, 9.2, 1.35), 9.2],
    fov: 46,
  },
  // Away: looking away from the low sun (sun behind camera) down the sunny lane toward cottages, villager & pond.
  away: {
    position: [-1.2, camY(-1.2, -10.8, 2.55), -10.8],
    target: [3.5, camY(3.5, 7.5, 1.25), 7.5],
    fov: 48,
  },
  // Motion: framing bakery chimney smoke, gliding pond skater, snowflakes, swaying pines, and villager + dog.
  motion: {
    position: [2.2, camY(2.2, 13.0, 2.95), 13.0],
    target: [8.6, camY(8.6, 3.2, 1.9), 3.2],
    fov: 48,
  },
};

function applyCamera(name) {
  const c = cameras[name];
  if (!c) return;
  world.activeCam = name;
  camera.position.set(...c.position);
  controls.target.set(...c.target);
  if (c.fov) {
    camera.fov = c.fov;
    camera.updateProjectionMatrix();
  }
  controls.update();

  document.querySelectorAll('.pill[data-cam]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === name);
  });
}

applyCamera('hero');

// Install world-taste browser check hook
installWorldTaste({
  camera,
  controls,
  cameras,
  setTimeScale: (s) => {
    world.timeScale = s;
  },
  beforeShot: (name) => {
    world.tourActive = false;
    world.activeCam = name;
    if (hudEl) hudEl.classList.add('hidden');
  },
});

// HUD & keyboard controls
const camOrder = ['hero', 'wide', 'ground', 'away', 'motion'];
document.querySelectorAll('.pill[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    world.tourActive = false;
    updateTourBtn();
    applyCamera(btn.dataset.cam);
  });
});

const tourBtn = document.getElementById('btn-tour');
const audioBtn = document.getElementById('btn-audio');

function updateTourBtn() {
  if (tourBtn) tourBtn.classList.toggle('active', world.tourActive);
}

if (tourBtn) {
  tourBtn.addEventListener('click', () => {
    world.tourActive = !world.tourActive;
    world.tourTime = 0;
    updateTourBtn();
  });
}

if (audioBtn) {
  audioBtn.addEventListener('click', () => {
    const on = audio.toggle();
    audioBtn.classList.toggle('active', on);
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '5') {
    world.tourActive = false;
    updateTourBtn();
    applyCamera(camOrder[Number(e.key) - 1]);
  } else if (e.key.toLowerCase() === 'c') {
    world.tourActive = !world.tourActive;
    world.tourTime = 0;
    updateTourBtn();
  } else if (e.key.toLowerCase() === 'm') {
    const on = audio.toggle();
    if (audioBtn) audioBtn.classList.toggle('active', on);
  }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
  smaaPass.setSize(w * dpr, h * dpr);
});

const clock = new THREE.Clock();
let loaderHidden = false;
const loaderEl = document.getElementById('loader');

function animate() {
  requestAnimationFrame(animate);

  const rawDt = Math.min(clock.getDelta(), 0.08);
  const dt = rawDt * world.timeScale;

  // Drift clouds gently across morning sky
  for (const c of cloudMeshes) {
    c.position.x = c.userData.baseX + Math.sin(clock.elapsedTime * 0.04 * c.userData.speed + c.userData.phase) * 3.5;
  }

  life.update(dt);
  audio.update(dt);

  if (world.tourActive) {
    world.tourTime += dt * 0.14;
    const idx = Math.floor(world.tourTime) % camOrder.length;
    const nextIdx = (idx + 1) % camOrder.length;
    const frac = THREE.MathUtils.smoothstep(world.tourTime - Math.floor(world.tourTime), 0.15, 0.85);
    const cA = cameras[camOrder[idx]];
    const cB = cameras[camOrder[nextIdx]];
    camera.position.set(
      THREE.MathUtils.lerp(cA.position[0], cB.position[0], frac),
      THREE.MathUtils.lerp(cA.position[1], cB.position[1], frac),
      THREE.MathUtils.lerp(cA.position[2], cB.position[2], frac)
    );
    controls.target.set(
      THREE.MathUtils.lerp(cA.target[0], cB.target[0], frac),
      THREE.MathUtils.lerp(cA.target[1], cB.target[1], frac),
      THREE.MathUtils.lerp(cA.target[2], cB.target[2], frac)
    );
  }

  controls.update();
  composer.render();

  if (!loaderHidden && loaderEl) {
    loaderHidden = true;
    loaderEl.classList.add('hidden');
  }
}

animate();
