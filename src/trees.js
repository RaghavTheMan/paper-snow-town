import * as THREE from 'three';
import { heightAt, laneDistAt, TRACK_X } from './terrain.js';
import { makePaperMaterial } from './paperMaterials.js';

/**
 * Procedural folded-paper conifers (3–5 stacked octagonal paper tiers + crisp snow-cap tiers)
 * in 3 distinct winter foliage hues, placed in natural clumps with clear scale contrast.
 */
export function makeTrees(scene) {
  const group = new THREE.Group();
  group.name = 'PaperTrees';

  const trunkMat = makePaperMaterial(0x6b4b38, { roughness: 0.92, flatShading: true });
  const snowCapMat = makePaperMaterial(0xf5f1ea, { roughness: 0.88, flatShading: true });

  // 3 distinct winter foliage greens (never one uniform green, lifted so shaded sides stay rich)
  const pineMats = [
    makePaperMaterial(0x3b6355, { roughness: 0.9, flatShading: true }), // deep spruce
    makePaperMaterial(0x4d747e, { roughness: 0.9, flatShading: true }), // dusty slate-pine
    makePaperMaterial(0x5e806b, { roughness: 0.9, flatShading: true }), // muted winter sage
  ];

  // Hand-curated clumps + seeded scatter outside lane, cottages, and pond
  const treePlacements = [
    // Foreground left & right framing clumps
    { x: -7.2, z: 16.5, s: 1.15, g: 0 },
    { x: -9.5, z: 14.2, s: 1.45, g: 1 },
    { x: -6.2, z: 12.2, s: 0.62, g: 2 }, // small sapling for scale contrast
    { x: 8.8, z: 17.2, s: 1.25, g: 1 },
    { x: 11.4, z: 15.0, s: 1.65, g: 0 },
    { x: 6.5, z: 14.8, s: 0.55, g: 2 },

    // Midground clusters behind & between cottages
    { x: -12.5, z: 6.5, s: 1.5, g: 0 },
    { x: -14.8, z: 3.5, s: 1.8, g: 2 },
    { x: -11.8, z: -2.0, s: 1.2, g: 1 },
    { x: -15.5, z: -7.5, s: 1.75, g: 0 },
    { x: -12.0, z: -13.0, s: 1.55, g: 2 },
    { x: -16.5, z: -16.5, s: 2.0, g: 1 },

    // Behind bakery & chapel hill
    { x: -11.5, z: -21.5, s: 1.85, g: 0 },
    { x: -7.8, z: -25.0, s: 2.1, g: 2 },
    { x: -2.5, z: -24.5, s: 1.6, g: 1 },
    { x: 2.8, z: -23.0, s: 1.9, g: 0 },
    { x: 8.5, z: -21.0, s: 1.7, g: 2 },
    { x: 13.5, z: -18.5, s: 2.05, g: 1 },

    // East side & behind the frozen pond (kept clear of railway corridor at TRACK_X = 25.2)
    { x: 11.5, z: -9.5, s: 1.35, g: 2 },
    { x: 15.2, z: -6.0, s: 1.65, g: 0 },
    { x: 20.6, z: -8.5, s: 1.65, g: 1 },
    { x: 29.8, z: 5.5, s: 1.55, g: 2 },
    { x: 29.4, z: 12.0, s: 1.4, g: 0 },
    { x: 17.5, z: 14.5, s: 1.15, g: 1 },

    // Small saplings near cottages/bridge for crisp scale contrast
    { x: 4.5, z: 9.2, s: 0.48, g: 0 },
    { x: -4.8, z: -4.2, s: 0.52, g: 1 },
    { x: 5.2, z: -12.8, s: 0.58, g: 2 },
  ];

  // Add outer perimeter treeline clumps so the hillside feels nestled in forest
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const rad = 25 + rand() * 24;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad - 4;

    // Keep clear of the foreground lane view corridor, pond, and railway track corridor
    if (z > 14 && Math.abs(x) < 9) continue;
    if (laneDistAt(x, z) < 6.5) continue;
    if (Math.abs(x - TRACK_X) < 4.2) continue;
    if (Math.hypot((x - 13.5) / 8.5, (z - 5.5) / 6.8) < 1.1) continue;

    treePlacements.push({
      x,
      z,
      s: 1.1 + rand() * 1.15,
      g: i % 3,
    });
  }

  const animatedTrees = [];

  for (let i = 0; i < treePlacements.length; i++) {
    const tp = treePlacements[i];
    const y = heightAt(tp.x, tp.z);
    const tree = buildPaperPine(tp.s, pineMats[tp.g], snowCapMat, trunkMat, i);
    tree.position.set(tp.x, y - 0.18, tp.z);
    tree.rotation.y = (i * 1.37) % (Math.PI * 2);
    tree.userData = {
      baseRotZ: (rand() - 0.5) * 0.03,
      baseRotX: (rand() - 0.5) * 0.03,
      phase: i * 0.83,
      swayAmp: 0.016 / Math.sqrt(Math.max(0.5, tp.s)),
    };
    group.add(tree);
    animatedTrees.push(tree);
  }

  scene.add(group);
  return { group, animatedTrees };
}

function buildPaperPine(scale, foliageMat, snowMat, trunkMat, variant) {
  const tree = new THREE.Group();
  const tiers = scale < 0.7 ? 3 : scale > 1.5 ? 5 : 4;

  const trunkH = 1.4 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, trunkH, 6),
    trunkMat
  );
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const sides = 7 + (variant % 2);
  let curY = trunkH * 0.65;

  for (let t = 0; t < tiers; t++) {
    const frac = t / tiers;
    const radius = (1.55 - frac * 0.92) * scale;
    const coneH = (1.45 - frac * 0.35) * scale;

    // Folded paper pine tier
    const coneGeo = new THREE.ConeGeometry(radius, coneH, sides, 1);
    const cone = new THREE.Mesh(coneGeo, foliageMat);
    cone.position.y = curY + coneH * 0.5;
    cone.rotation.y = t * 0.35;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);

    // Crisp folded paper snow cap sitting over the upper half of each tier
    const capRadius = radius * 0.68;
    const capH = coneH * 0.52;
    const capGeo = new THREE.ConeGeometry(capRadius, capH, sides, 1);
    const cap = new THREE.Mesh(capGeo, snowMat);
    cap.position.y = curY + coneH - capH * 0.45;
    cap.rotation.y = t * 0.35;
    cap.castShadow = true;
    cap.receiveShadow = true;
    tree.add(cap);

    curY += coneH * 0.58;
  }

  return tree;
}
