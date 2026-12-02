import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { installWorldTaste } from './world-taste-hook.js';
import { heightAt, laneXAt, TRACK_X, TRACK_Y } from './terrain.js';
import { makeRenderer, makeSkyAndLight, makePostProcessing } from './skyAndLight.js';
import { makeTerrain } from './terrain.js';
import { makePondAndBridge } from './water.js';
import { makeTrees } from './trees.js';
import { makeTown } from './town.js';
import { makeProps } from './props.js';
import { makeLife } from './life.js';
import { WinterAudio } from './audio.js';
import { makeTownStationTrack, makePaperTrain, STATION_Z } from './train.js';
import { makeInfiniteWorld } from './infiniteWorld.js';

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

// Shared sky, sun, clouds, and post-processing
const { cloudMeshes } = makeSkyAndLight(scene, renderer);
const { composer, bloomPass, smaaPass } = makePostProcessing(renderer, scene, camera);

// Town world container (toggled off during infinite outside-world ride)
const townGroup = new THREE.Group();
townGroup.name = 'PaperSnowTownRoot';
scene.add(townGroup);

makeTerrain(townGroup);
makePondAndBridge(townGroup);
const { animatedTrees } = makeTrees(townGroup);
const { chimneys, bakerySign } = makeTown(townGroup);
makeProps(townGroup);
makeTownStationTrack(townGroup);
const life = makeLife(townGroup, { chimneys, animatedTrees, bakerySign });

// Infinite outside-world treadmill & shared paper steam train
const infiniteWorld = makeInfiniteWorld(scene);
const train = makePaperTrain(scene);
train.root.position.set(TRACK_X, TRACK_Y, STATION_Z);

const audio = new WinterAudio();

const RIDE_MODES = ['side', 'window', 'trackside'];
const RIDE_LABELS = {
  side: '🎥 View: Side',
  window: '🎥 View: Window',
  trackside: '🎥 View: Trackside',
};

const world = {
  timeScale: 1.0,
  tourActive: false,
  tourTime: 0,
  activeCam: 'hero',
  rideState: 'idle', // 'idle' | 'departing' | 'infinite' | 'arriving_outside' | 'arriving_town'
  rideMode: 'side',
  trainSpeed: 0,
  arriveTimer: 0,
  fading: false,
};

// Fixed town cameras computed cleanly relative to terrain heightAt(x, z)
const camY = (x, z, offset) => heightAt(x, z) + offset;

const cameras = {
  hero: {
    position: [laneXAt(17.5) + 0.45, camY(laneXAt(17.5) + 0.45, 17.5, 1.85), 17.5],
    target: [-0.8, camY(-0.8, -5.0, 2.2), -5.0],
    fov: 48,
  },
  wide: {
    position: [-9.5, camY(-9.5, 22.5, 7.2), 22.5],
    target: [2.5, camY(2.5, -2.0, 2.2), -2.0],
    fov: 46,
  },
  ground: {
    position: [-0.2, camY(-0.2, 14.2, 1.55), 14.2],
    target: [-5.2, camY(-5.2, 9.2, 1.35), 9.2],
    fov: 46,
  },
  away: {
    position: [-1.2, camY(-1.2, -10.8, 2.55), -10.8],
    target: [3.5, camY(3.5, 7.5, 1.25), 7.5],
    fov: 48,
  },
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

// DOM refs
const townHud = document.getElementById('town-hud');
const rideHud = document.getElementById('ride-hud');
const rideStatus = document.getElementById('ride-status');
const mistEl = document.getElementById('mist-fade');
const tourBtn = document.getElementById('btn-tour');
const audioBtn = document.getElementById('btn-audio');
const rideAudioBtn = document.getElementById('btn-ride-audio');
const trainCamBtn = document.getElementById('btn-train-cam');
const departBtn = document.getElementById('btn-depart');
const arriveBtn = document.getElementById('btn-arrive');
const cancelRideBtn = document.getElementById('btn-cancel-ride');

function syncHudVisibility() {
  const riding = world.rideState !== 'idle';
  if (townHud) townHud.classList.toggle('hidden', riding);
  if (rideHud) rideHud.classList.toggle('hidden', !riding);
  if (trainCamBtn) trainCamBtn.textContent = RIDE_LABELS[world.rideMode];
}

function updateTourBtn() {
  if (tourBtn) tourBtn.classList.toggle('active', world.tourActive);
}

function syncAudioBtns(on) {
  if (audioBtn) audioBtn.classList.toggle('active', on);
  if (rideAudioBtn) rideAudioBtn.classList.toggle('active', on);
}

function runMistTransition(onSwitch) {
  if (world.fading) return;
  world.fading = true;
  if (mistEl) mistEl.classList.add('active');
  setTimeout(() => {
    onSwitch();
    if (mistEl) mistEl.classList.remove('active');
    setTimeout(() => {
      world.fading = false;
    }, 420);
  }, 440);
}

function enterTownIdle(resetCam = false) {
  world.rideState = 'idle';
  world.trainSpeed = 0;
  world.fading = false;
  if (mistEl) mistEl.classList.remove('active');
  townGroup.visible = true;
  infiniteWorld.group.visible = false;
  train.root.position.set(TRACK_X, TRACK_Y, STATION_Z);
  controls.enabled = true;
  audio.setTrainSpeed(0);
  syncHudVisibility();
  if (resetCam) {
    const sx = TRACK_X - 7.4;
    const sz = STATION_Z + 11.5;
    camera.position.set(sx, Math.max(TRACK_Y + 3.2, heightAt(sx, sz) + 2.6), sz);
    controls.target.set(TRACK_X - 0.5, TRACK_Y + 1.35, STATION_Z - 1.2);
    camera.fov = 48;
    camera.updateProjectionMatrix();
    controls.update();
  }
}

function startJourneyOut() {
  if (world.rideState !== 'idle' || world.fading) return;
  world.tourActive = false;
  updateTourBtn();
  world.rideState = 'departing';
  world.trainSpeed = 1.2;
  controls.enabled = false;
  if (rideStatus) rideStatus.textContent = 'Departing Paper Snow Town...';
  syncHudVisibility();
  audio.playWhistle();
}

function startJourneyToTown() {
  if (world.rideState !== 'idle' || world.fading) return;
  world.tourActive = false;
  updateTourBtn();
  controls.enabled = false;
  if (rideStatus) rideStatus.textContent = 'Approaching Paper Snow Town...';
  syncHudVisibility();
  audio.playWhistle();

  runMistTransition(() => {
    townGroup.visible = false;
    infiniteWorld.group.visible = true;
    infiniteWorld.reset();
    train.root.position.set(0, 0, 0);
    world.trainSpeed = 13.5;
    world.arriveTimer = 4.6;
    world.rideState = 'arriving_outside';
    snapRideCamera();
  });
}

function cancelAndReturnToTown() {
  if (world.rideState === 'idle') return;
  if (world.rideState === 'arriving_town') {
    enterTownIdle(true);
    return;
  }
  if (world.fading) return;
  if (rideStatus) rideStatus.textContent = 'Returning to Paper Snow Town...';
  audio.playWhistle();
  runMistTransition(() => {
    switchToArrivingTown();
  });
}

function switchToInfiniteRide() {
  townGroup.visible = false;
  infiniteWorld.group.visible = true;
  infiniteWorld.reset();
  train.root.position.set(0, 0, 0);
  world.trainSpeed = 13.5;
  world.rideState = 'infinite';
  if (rideStatus) rideStatus.textContent = 'Infinite Winter Ride';
  syncHudVisibility();
  snapRideCamera();
}

function switchToArrivingTown() {
  infiniteWorld.group.visible = false;
  townGroup.visible = true;
  train.root.position.set(TRACK_X, TRACK_Y, 40.0);
  world.trainSpeed = 12.0;
  world.rideState = 'arriving_town';
  if (rideStatus) rideStatus.textContent = 'Arriving at Paper Snow Station...';
  syncHudVisibility();
  snapRideCamera();
}

function getRideCameraPose() {
  const tp = train.root.position;
  if (world.rideMode === 'window') {
    // Beside front passenger coach window angled forward-left across passing snow valley & pines
    return {
      pos: [tp.x - 0.95, tp.y + 1.65, tp.z + 4.8],
      target: [tp.x - 8.0, tp.y + 1.9, tp.z - 12.0],
      fov: 54,
    };
  }
  if (world.rideMode === 'trackside') {
    // Low dramatic trackside shot along the clear railway shoulder looking back at the locomotive
    return {
      pos: [tp.x - 3.6, tp.y + 1.55, tp.z - 11.8],
      target: [tp.x, tp.y + 1.55, tp.z + 1.5],
      fov: 46,
    };
  }
  // 'side' chase view close to track framing locomotive, curled steam plume, and coaches unobstructed
  return {
    pos: [tp.x - 5.4, tp.y + 3.1, tp.z + 9.2],
    target: [tp.x, tp.y + 1.45, tp.z + 1.4],
    fov: 48,
  };
}

function snapRideCamera() {
  const pose = getRideCameraPose();
  camera.position.set(...pose.pos);
  controls.target.set(...pose.target);
  camera.fov = pose.fov;
  camera.updateProjectionMatrix();
  controls.update();
}

function cycleRideCamera() {
  const idx = (RIDE_MODES.indexOf(world.rideMode) + 1) % RIDE_MODES.length;
  world.rideMode = RIDE_MODES[idx];
  if (trainCamBtn) trainCamBtn.textContent = RIDE_LABELS[world.rideMode];
  if (world.rideState !== 'idle') snapRideCamera();
}

// Install world-taste browser check hook (resets train cleanly to idle town station)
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
    enterTownIdle(false);
    if (hudEl) hudEl.classList.add('hidden');
  },
});

// Expose train controls for automated Playwright checks & console exploration
window.__paperTrain = {
  depart: startJourneyOut,
  arrive: startJourneyToTown,
  cancel: cancelAndReturnToTown,
  setRideCam: (mode) => {
    if (RIDE_MODES.includes(mode)) {
      world.rideMode = mode;
      if (trainCamBtn) trainCamBtn.textContent = RIDE_LABELS[mode];
      if (world.rideState !== 'idle') snapRideCamera();
    }
  },
  getState: () => ({
    rideState: world.rideState,
    rideMode: world.rideMode,
    speed: world.trainSpeed,
    trainZ: train.root.position.z,
  }),
};

// HUD & keyboard bindings
const camOrder = ['hero', 'wide', 'ground', 'away', 'motion'];
document.querySelectorAll('.pill[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (world.rideState !== 'idle') return;
    world.tourActive = false;
    updateTourBtn();
    applyCamera(btn.dataset.cam);
  });
});

if (tourBtn) {
  tourBtn.addEventListener('click', () => {
    if (world.rideState !== 'idle') return;
    world.tourActive = !world.tourActive;
    world.tourTime = 0;
    updateTourBtn();
  });
}

if (audioBtn) {
  audioBtn.addEventListener('click', () => {
    syncAudioBtns(audio.toggle());
  });
}
if (rideAudioBtn) {
  rideAudioBtn.addEventListener('click', () => {
    syncAudioBtns(audio.toggle());
  });
}
if (departBtn) departBtn.addEventListener('click', startJourneyOut);
if (arriveBtn) arriveBtn.addEventListener('click', startJourneyToTown);
if (cancelRideBtn) cancelRideBtn.addEventListener('click', cancelAndReturnToTown);
if (trainCamBtn) trainCamBtn.addEventListener('click', cycleRideCamera);

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.key >= '1' && e.key <= '5' && world.rideState === 'idle') {
    world.tourActive = false;
    updateTourBtn();
    applyCamera(camOrder[Number(e.key) - 1]);
  } else if (k === 'c' && world.rideState === 'idle') {
    world.tourActive = !world.tourActive;
    world.tourTime = 0;
    updateTourBtn();
  } else if (k === 'm') {
    syncAudioBtns(audio.toggle());
  } else if (k === 'v' && world.rideState !== 'idle') {
    cycleRideCamera();
  } else if (e.key === 'Escape' && world.rideState !== 'idle') {
    cancelAndReturnToTown();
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

  // Drift paper clouds gently across morning sky
  for (const c of cloudMeshes) {
    c.position.x = c.userData.baseX + Math.sin(clock.elapsedTime * 0.04 * c.userData.speed + c.userData.phase) * 3.5;
  }

  if (townGroup.visible) {
    life.update(dt);
  }

  // Journey state machine
  if (world.rideState === 'departing') {
    world.trainSpeed = THREE.MathUtils.lerp(world.trainSpeed, 13.5, Math.min(1, dt * 1.4));
    train.root.position.z -= world.trainSpeed * dt;
    if (train.root.position.z <= -37.5 && !world.fading) {
      runMistTransition(switchToInfiniteRide);
    }
  } else if (world.rideState === 'infinite') {
    world.trainSpeed = 13.5;
    infiniteWorld.update(dt, world.trainSpeed);
  } else if (world.rideState === 'arriving_outside') {
    world.trainSpeed = 13.5;
    infiniteWorld.update(dt, world.trainSpeed);
    world.arriveTimer -= dt;
    if (world.arriveTimer <= 0 && !world.fading) {
      runMistTransition(switchToArrivingTown);
    }
  } else if (world.rideState === 'arriving_town') {
    const distLeft = train.root.position.z - STATION_Z;
    const targetSpeed = THREE.MathUtils.clamp(distLeft * 0.65, 1.3, 12.0);
    world.trainSpeed = THREE.MathUtils.lerp(world.trainSpeed, targetSpeed, Math.min(1, dt * 3.0));
    train.root.position.z -= world.trainSpeed * dt;
    if (train.root.position.z <= STATION_Z) {
      enterTownIdle(true);
    }
  }

  train.update(dt, world.trainSpeed);
  audio.setTrainSpeed(world.trainSpeed);
  audio.update(dt);

  if (world.rideState !== 'idle') {
    const pose = getRideCameraPose();
    const lerpAmt = Math.min(1, dt * 5.0);
    camera.position.lerp(new THREE.Vector3(...pose.pos), lerpAmt);
    controls.target.lerp(new THREE.Vector3(...pose.target), lerpAmt);
    if (Math.abs(camera.fov - pose.fov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, pose.fov, lerpAmt);
      camera.updateProjectionMatrix();
    }
  } else if (world.tourActive) {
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
