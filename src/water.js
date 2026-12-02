import * as THREE from 'three';
import { WATER_Y, heightAt } from './terrain.js';
import { makePaperMaterial } from './paperMaterials.js';

/**
 * Frozen paper-sheen pond in the village hollow around (13.5, 5.5),
 * complete with concentric ice-cut rings, scalloped snowy shore collar,
 * cattails/reeds, and an arched folded-paper footbridge.
 */
export function makePondAndBridge(scene) {
  const group = new THREE.Group();
  group.name = 'FrozenPondAndBridge';

  const cx = 13.5;
  const cz = 5.5;

  // Main frozen pond surface (low roughness paper sheen to catch morning sky & sun glint)
  const pondGeo = new THREE.CircleGeometry(6.3, 28);
  pondGeo.rotateX(-Math.PI / 2);
  pondGeo.scale(1.12, 1, 0.84);

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xc2dced,
    emissive: 0x3e5c7a,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.05,
    flatShading: true,
  });
  const pondMesh = new THREE.Mesh(pondGeo, iceMat);
  pondMesh.position.set(cx, WATER_Y, cz);
  pondMesh.receiveShadow = true;
  group.add(pondMesh);

  // Subtle paler ice-paper inner & outer cut rings
  const ringMat = makePaperMaterial(0xcbe2f2, {
    roughness: 0.35,
    flatShading: true,
  });
  for (const [rIn, rOut, dy] of [
    [5.35, 5.75, 0.012],
    [3.35, 3.62, 0.014],
  ]) {
    const rGeo = new THREE.RingGeometry(rIn, rOut, 28);
    rGeo.rotateX(-Math.PI / 2);
    rGeo.scale(1.12, 1, 0.84);
    const rMesh = new THREE.Mesh(rGeo, ringMat);
    rMesh.position.set(cx, WATER_Y + dy, cz);
    rMesh.receiveShadow = true;
    group.add(rMesh);
  }

  // Scalloped snow-paper bank stones & reed clumps around shoreline
  const bankSnowMat = makePaperMaterial(0xf3eee7, { roughness: 0.9, flatShading: true });
  const reedMat = makePaperMaterial(0x7c6a51, { roughness: 0.9, flatShading: true });
  const cattailMat = makePaperMaterial(0x523725, { roughness: 0.92, flatShading: true });

  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const rx = 6.75 * 1.12;
    const rz = 6.75 * 0.84;
    const bx = cx + Math.cos(ang) * rx;
    const bz = cz + Math.sin(ang) * rz;
    const by = Math.max(WATER_Y + 0.02, heightAt(bx, bz));

    const padGeo = new THREE.CylinderGeometry(0.65, 0.9, 0.24, 7);
    const pad = new THREE.Mesh(padGeo, bankSnowMat);
    pad.position.set(bx, by + 0.04, bz);
    pad.rotation.y = ang;
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);

    // Scatter folded-paper reeds in a few shore clusters
    if (i % 3 === 0) {
      for (let r = 0; r < 4; r++) {
        const stemH = 0.55 + (r % 3) * 0.18;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, stemH, 5), reedMat);
        const ox = (r - 1.5) * 0.14;
        const oz = ((r * 7) % 3 - 1) * 0.12;
        stem.position.set(bx + ox, WATER_Y + stemH * 0.5, bz + oz);
        stem.rotation.z = (r - 1.5) * 0.09;
        stem.castShadow = true;
        group.add(stem);

        if (r % 2 === 0) {
          const head = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 6), cattailMat);
          head.position.set(bx + ox - stem.rotation.z * 0.2, WATER_Y + stemH - 0.05, bz + oz);
          head.rotation.z = stem.rotation.z;
          group.add(head);
        }
      }
    }
  }

  // Arched folded-paper footbridge spanning the western edge of the pond
  const bridge = makeFootbridge();
  const bridgeX = 7.4;
  const bridgeZ = 5.4;
  bridge.position.set(bridgeX, WATER_Y + 0.32, bridgeZ);
  bridge.rotation.y = 0.28;
  group.add(bridge);

  scene.add(group);
  return group;
}

function makeFootbridge() {
  const b = new THREE.Group();
  const woodMat = makePaperMaterial(0x7c5a43, { roughness: 0.88, flatShading: true });
  const darkWoodMat = makePaperMaterial(0x5b402f, { roughness: 0.9, flatShading: true });
  const snowMat = makePaperMaterial(0xf5f0e8, { roughness: 0.9, flatShading: true });

  const span = 5.6;
  const plankCount = 13;

  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1) - 0.5;
    const x = t * span;
    const archY = Math.cos(t * Math.PI) * 0.72;
    const slopeAngle = -Math.sin(t * Math.PI) * 0.38;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 1.65), woodMat);
    plank.position.set(x, archY, 0);
    plank.rotation.z = slopeAngle;
    plank.castShadow = true;
    plank.receiveShadow = true;
    b.add(plank);

    // Thin snow blanket on each plank
    const pSnow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 1.52), snowMat);
    pSnow.position.set(x, archY + 0.06, 0);
    pSnow.rotation.z = slopeAngle;
    pSnow.receiveShadow = true;
    b.add(pSnow);

    // Side posts at regular intervals
    if (i % 3 === 0) {
      for (const side of [-0.76, 0.76]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.11), darkWoodMat);
        post.position.set(x, archY + 0.38, side);
        post.castShadow = true;
        b.add(post);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.11, 4), snowMat);
        cap.position.set(x, archY + 0.81, side);
        cap.rotation.y = Math.PI / 4;
        b.add(cap);
      }
    }
  }

  // Curved handrail beams + snow ribbons on both sides
  for (const side of [-0.76, 0.76]) {
    for (let i = 0; i < plankCount - 1; i++) {
      const t0 = i / (plankCount - 1) - 0.5;
      const t1 = (i + 1) / (plankCount - 1) - 0.5;
      const x0 = t0 * span;
      const x1 = t1 * span;
      const y0 = Math.cos(t0 * Math.PI) * 0.72 + 0.72;
      const y1 = Math.cos(t1 * Math.PI) * 0.72 + 0.72;

      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.08, 0.09), darkWoodMat);
      rail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, side);
      rail.rotation.z = Math.atan2(dy, dx);
      rail.castShadow = true;
      b.add(rail);

      const railSnow = new THREE.Mesh(new THREE.BoxGeometry(len + 0.03, 0.045, 0.1), snowMat);
      railSnow.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.055, side);
      railSnow.rotation.z = Math.atan2(dy, dx);
      b.add(railSnow);
    }
  }

  return b;
}
