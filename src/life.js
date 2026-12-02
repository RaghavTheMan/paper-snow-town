import * as THREE from 'three';
import { WATER_Y, heightAt } from './terrain.js';
import { makePaperMaterial } from './paperMaterials.js';

/**
 * Living paper-craft motion (strictly scaled by `dt * timeScale` so 0.25x slow-motion holds up):
 * - Curled paper-ribbon chimney smoke rising & twirling from cottage chimneys
 * - Drifting folded-paper hexagonal snowflakes
 * - Out-of-phase wind sway on conifers and hanging bakery signboard
 * - Bundled-up paper villager in red scarf + tiny paper dog grounded beside the bridge path
 */
export function makeLife(scene, { chimneys, animatedTrees, bakerySign }) {
  const group = new THREE.Group();
  group.name = 'PaperLife';

  // 1. Curled paper ribbon smoke plumes rising from cottage chimneys
  scene.updateMatrixWorld(true);
  const smokeMat = makePaperMaterial(0xf5f1eb, {
    roughness: 0.92,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    flatShading: true,
    emissive: 0xdce4f0,
    emissiveIntensity: 0.42,
  });

  const ribbonGeo = buildCurledPaperRibbonGeo();
  const smokeRibbons = [];

  for (let c = 0; c < chimneys.length; c++) {
    const origin = new THREE.Vector3();
    chimneys[c].getWorldPosition(origin);

    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(ribbonGeo, smokeMat.clone());
      m.castShadow = false;
      m.userData = {
        origin: origin.clone(),
        phase: k / 3 + c * 0.19,
        speed: 0.42 + (c % 3) * 0.05,
        spin: 1.5 + (k % 2) * 0.45,
      };
      group.add(m);
      smokeRibbons.push(m);
    }
  }

  // 2. Drifting folded-paper snowflakes (hexagonal matte paper flakes)
  const flakeCount = 170;
  const flakeGeo = new THREE.CircleGeometry(0.095, 6);
  const flakeMat = makePaperMaterial(0xfaf7f2, {
    roughness: 0.85,
    side: THREE.DoubleSide,
    flatShading: true,
    emissive: 0xeaf0f8,
    emissiveIntensity: 0.62,
  });

  const flakes = [];
  let seed = 31337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < flakeCount; i++) {
    const f = new THREE.Mesh(flakeGeo, flakeMat);
    const x = (rand() - 0.5) * 44;
    const z = (rand() - 0.5) * 44;
    const y = 0.6 + rand() * 13.5;
    f.position.set(x, y, z);
    f.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    f.scale.setScalar(0.7 + rand() * 0.95);
    f.userData = {
      baseX: x,
      baseZ: z,
      fallSpeed: 0.95 + rand() * 0.85,
      driftPhase: rand() * Math.PI * 2,
      tumbleX: (rand() - 0.5) * 2.2,
      tumbleY: (rand() - 0.5) * 2.2,
    };
    group.add(f);
    flakes.push(f);
  }

  // 3. Cozy folded-paper villager & paper dog near the bridge path (4.2, 5.1)
  const { villager, dog, villagerHead, dogTail, dogHead } = buildVillagerAndDog();
  const vx = 4.25;
  const vz = 5.15;
  const vy = heightAt(vx, vz);
  villager.position.set(vx, vy, vz);
  villager.rotation.y = 0.72;
  group.add(villager);

  const dx = 3.45;
  const dz = 5.65;
  const dy = heightAt(dx, dz);
  dog.position.set(dx, dy, dz);
  dog.rotation.y = 0.42;
  group.add(dog);

  // 4. Gliding folded-paper skater on the frozen pond (cleanly visible in motion & 0.25x strip)
  const { skater, scarfTail: skaterScarf } = buildPondSkater();
  group.add(skater);

  // 5. Three folded-paper birds circling lazily above the rooftops
  const birds = [];
  const birdMat = makePaperMaterial(0xf7f3ec, { roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  for (let b = 0; b < 4; b++) {
    const bird = buildPaperBird(birdMat);
    bird.userData = {
      radius: 9 + b * 2.2,
      height: 8.5 + b * 1.1,
      speed: 0.38 + b * 0.04,
      phase: b * 1.55,
    };
    group.add(bird);
    birds.push(bird);
  }

  scene.add(group);

  let simTime = 0;

  function update(dt) {
    simTime += dt;

    // Curled paper smoke rising downwind (+X, +Z gentle morning breeze)
    for (const r of smokeRibbons) {
      const ud = r.userData;
      const t = (ud.phase + simTime * ud.speed) % 1;
      r.position.set(
        ud.origin.x + t * 1.5 + Math.sin(simTime * 2.0 + ud.phase * 6) * 0.16,
        ud.origin.y + 0.1 + t * 4.2,
        ud.origin.z + t * 0.75 + Math.cos(simTime * 1.6 + ud.phase * 5) * 0.12
      );
      r.rotation.y = simTime * ud.spin + ud.phase * 6;
      const s = 0.48 + Math.sin(t * Math.PI) * 0.88;
      r.scale.setScalar(s);
      r.material.opacity = Math.sin(t * Math.PI) * 0.88;
    }

    // Drifting paper snowflakes
    for (const f of flakes) {
      const ud = f.userData;
      f.position.y -= ud.fallSpeed * dt;
      if (f.position.y < 0.2) f.position.y = 14.0;
      f.position.x = ud.baseX + Math.sin(simTime * 1.1 + ud.driftPhase) * 1.05;
      f.position.z = ud.baseZ + Math.cos(simTime * 0.9 + ud.driftPhase) * 0.8;
      f.rotation.x += ud.tumbleX * dt;
      f.rotation.y += ud.tumbleY * dt;
    }

    // Out-of-phase conifer wind sway
    for (const tree of animatedTrees) {
      const ud = tree.userData;
      const w = Math.sin(simTime * 1.35 + ud.phase) * ud.swayAmp;
      tree.rotation.z = ud.baseRotZ + w;
      tree.rotation.x = ud.baseRotX + w * 0.55;
    }

    // Bakery hanging signboard sway
    if (bakerySign) {
      bakerySign.rotation.z = Math.sin(simTime * 1.9) * 0.1;
    }

    // Subtle grounded villager & dog idle life (no sliding feet!)
    villagerHead.rotation.y = Math.sin(simTime * 0.95) * 0.26;
    villagerHead.rotation.z = Math.sin(simTime * 1.8) * 0.05;
    dogTail.rotation.z = Math.sin(simTime * 7.2) * 0.42;
    dogHead.rotation.y = -0.15 + Math.sin(simTime * 1.2) * 0.2;

    // Pond skater gliding smoothly in an oval on the frozen pond around (13.5, 5.5)
    const sa = simTime * 0.85;
    const sx = 13.5 + Math.cos(sa) * 3.1;
    const sz = 5.5 + Math.sin(sa) * 2.1;
    const nextSa = sa + 0.05;
    const nx = 13.5 + Math.cos(nextSa) * 3.1;
    const nz = 5.5 + Math.sin(nextSa) * 2.1;
    skater.position.set(sx, WATER_Y + 0.02, sz);
    skater.rotation.y = Math.atan2(nx - sx, nz - sz);
    skater.rotation.z = -0.12 + Math.sin(simTime * 2.2) * 0.05;
    skaterScarf.rotation.x = 0.55 + Math.sin(simTime * 5.0) * 0.16;

    // Origami birds gliding overhead
    for (const b of birds) {
      const ud = b.userData;
      const ang = simTime * ud.speed + ud.phase;
      const bx = Math.cos(ang) * ud.radius;
      const bz = -2 + Math.sin(ang) * ud.radius;
      const by = ud.height + Math.sin(simTime * 1.8 + ud.phase) * 0.45;
      b.position.set(bx, by, bz);
      b.rotation.y = -ang;
      const flap = Math.sin(simTime * 7.5 + ud.phase) * 0.42;
      b.children[0].rotation.z = flap;
      b.children[1].rotation.z = -flap;
    }
  }

  return { group, update };
}

function buildPondSkater() {
  const coatMat = makePaperMaterial(0x9a423b, { roughness: 0.86, flatShading: true });
  const scarfMat = makePaperMaterial(0xf3ece1, { roughness: 0.88, flatShading: true });
  const skinMat = makePaperMaterial(0xf1ccb0, { roughness: 0.86, flatShading: true });
  const darkMat = makePaperMaterial(0x2e3744, { roughness: 0.9, flatShading: true });

  const skater = new THREE.Group();
  for (const lx of [-0.08, 0.08]) {
    const skate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.24), darkMat);
    skate.position.set(lx, 0.03, 0);
    skater.add(skate);
  }
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.62, 7), coatMat);
  skirt.position.y = 0.38;
  skirt.castShadow = true;
  skater.add(skirt);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.22, 8), skinMat);
  head.position.y = 0.82;
  head.castShadow = true;
  skater.add(head);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 7), scarfMat);
  hat.position.y = 0.98;
  skater.add(hat);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.36), scarfMat);
  scarfTail.position.set(0, 0.68, -0.2);
  skater.add(scarfTail);

  return { skater, scarfTail };
}

function buildPaperBird(mat) {
  const bird = new THREE.Group();
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0.14, 0.42, 0, -0.06, 0, 0, -0.14], 3)
  );
  wingGeo.computeVertexNormals();
  const leftW = new THREE.Mesh(wingGeo, mat);
  const rightW = new THREE.Mesh(wingGeo, mat);
  rightW.scale.x = -1;
  bird.add(leftW, rightW);
  return bird;
}

function buildCurledPaperRibbonGeo() {
  const pts = [];
  const turns = 1.65;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI * 2 * turns;
    const rad = 0.08 + t * 0.16;
    pts.push(new THREE.Vector3(Math.cos(ang) * rad, t * 0.9, Math.sin(ang) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  // Thin flattened ribbon strip using TubeGeometry squashed slightly
  const geo = new THREE.TubeGeometry(curve, 18, 0.065, 4, false);
  geo.scale(1.2, 1.0, 0.45);
  return geo;
}

function buildVillagerAndDog() {
  const coatMat = makePaperMaterial(0x365b6d, { roughness: 0.88, flatShading: true });
  const scarfMat = makePaperMaterial(0xc44138, { roughness: 0.86, flatShading: true });
  const skinMat = makePaperMaterial(0xf1ccb0, { roughness: 0.86, flatShading: true });
  const bootMat = makePaperMaterial(0x47362b, { roughness: 0.9, flatShading: true });
  const whiteMat = makePaperMaterial(0xf5f0e8, { roughness: 0.88, flatShading: true });
  const dogMat = makePaperMaterial(0xc98a55, { roughness: 0.88, flatShading: true });

  // Villager
  const villager = new THREE.Group();
  for (const bx of [-0.1, 0.1]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.18), bootMat);
    boot.position.set(bx, 0.08, 0.02);
    boot.castShadow = true;
    villager.add(boot);
  }

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 0.66, 7), coatMat);
  coat.position.y = 0.48;
  coat.castShadow = true;
  villager.add(coat);

  // Arms in mittens
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.42, 6), coatMat);
    arm.position.set(sx * 0.24, 0.56, 0.02);
    arm.rotation.z = sx * 0.34;
    arm.castShadow = true;
    villager.add(arm);

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), scarfMat);
    mitten.position.set(sx * 0.32, 0.38, 0.05);
    villager.add(mitten);
  }

  // Red paper scarf collar + trailing tail
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.13, 7), scarfMat);
  scarf.position.y = 0.83;
  villager.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.05), scarfMat);
  scarfTail.position.set(0.12, 0.68, 0.17);
  scarfTail.rotation.z = -0.18;
  villager.add(scarfTail);

  const villagerHead = new THREE.Group();
  villagerHead.position.y = 0.98;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.26, 8), skinMat);
  head.position.y = 0.06;
  head.castShadow = true;
  villagerHead.add(head);

  // Eyes
  for (const ex of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.03), bootMat);
    eye.position.set(ex, 0.07, 0.16);
    villagerHead.add(eye);
  }

  // Knit cap + white pom-pom
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.28, 7), scarfMat);
  cap.position.y = 0.26;
  cap.castShadow = true;
  villagerHead.add(cap);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.07, 7), whiteMat);
  brim.position.y = 0.15;
  villagerHead.add(brim);

  const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), whiteMat);
  pom.position.y = 0.41;
  villagerHead.add(pom);

  villager.add(villagerHead);

  // Tiny folded-paper dog
  const dog = new THREE.Group();
  const dogBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.42), dogMat);
  dogBody.position.y = 0.22;
  dogBody.castShadow = true;
  dog.add(dogBody);

  for (const lx of [-0.07, 0.07]) {
    for (const lz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), dogMat);
      leg.position.set(lx, 0.06, lz);
      leg.castShadow = true;
      dog.add(leg);
    }
  }

  const dogCollar = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.07, 0.09), scarfMat);
  dogCollar.position.set(0, 0.29, 0.16);
  dog.add(dogCollar);

  const dogHead = new THREE.Group();
  dogHead.position.set(0, 0.34, 0.24);
  const dSkull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.17, 0.2), dogMat);
  dSkull.castShadow = true;
  dogHead.add(dSkull);
  const dSnout = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.1), whiteMat);
  dSnout.position.set(0, -0.02, 0.12);
  dogHead.add(dSnout);
  for (const ex of [-0.08, 0.08]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 4), bootMat);
    ear.position.set(ex, 0.11, -0.02);
    dogHead.add(ear);
  }
  dog.add(dogHead);

  const dogTail = new THREE.Group();
  dogTail.position.set(0, 0.28, -0.2);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), dogMat);
  tailMesh.position.set(0, 0.08, -0.04);
  tailMesh.rotation.x = -0.5;
  dogTail.add(tailMesh);
  dog.add(dogTail);

  return { villager, dog, villagerHead, dogTail, dogHead };
}
