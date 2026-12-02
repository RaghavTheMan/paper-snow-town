import * as THREE from 'three';
import { makePaperMaterial } from './paperMaterials.js';

export const WATER_Y = -0.55;
export const TRACK_X = 25.2;
export const TRACK_Y = 0.28;

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function noise2D(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, octaves = 4) {
  let f = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    f += amp * noise2D(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return f;
}

/**
 * Winding center X coordinate of the village lane for a given Z.
 */
export function laneXAt(z) {
  return Math.sin(z * 0.085) * 3.1 - z * 0.05;
}

/**
 * Signed distance helper from the winding village lane.
 */
export function laneDistAt(x, z) {
  return Math.abs(x - laneXAt(z));
}

/**
 * Deterministic terrain elevation at (x, z).
 * Forms a cozy village bowl, a winding snowy lane, a gentle chapel hill at the back-left,
 * and a pond basin around (13.5, 5.5).
 */
export function heightAt(x, z) {
  // Broad rolling hills rising gently behind the village and around perimeter
  const backRise = THREE.MathUtils.smoothstep(-z, 8, 52) * 5.8;
  const sideBowl = THREE.MathUtils.smoothstep(Math.hypot(x * 0.9, z * 0.7), 24, 72) * 8.5;

  // Soft paper-folded snow mounds
  const mounds = (fbm(x * 0.045 + 3.1, z * 0.045 + 1.7, 3) - 0.5) * 2.1;
  const drifts = (fbm(x * 0.14 + 8.4, z * 0.14 + 2.9, 2) - 0.5) * 0.38;

  let h = backRise + sideBowl + mounds + drifts;

  // Flatten slightly along the village lane so fences, lamps, and houses sit naturally
  const ld = laneDistAt(x, z);
  const laneMask = 1 - THREE.MathUtils.smoothstep(ld, 1.5, 4.8);
  const smoothBase = backRise * 0.88 + (fbm(x * 0.03 + 3.1, z * 0.03 + 1.7, 2) - 0.5) * 0.7;
  h = THREE.MathUtils.lerp(h, smoothBase - 0.08, laneMask * 0.85);

  // Gently level pads under key building zones & chapel hill
  const chapelDist = Math.hypot(x + 5.5, z + 18.5);
  const chapelPad = 1 - THREE.MathUtils.smoothstep(chapelDist, 3.2, 6.5);
  h = THREE.MathUtils.lerp(h, 2.05, chapelPad * 0.85);

  // Carve the pond basin at (13.5, 5.5)
  const px = (x - 13.5) / 7.2;
  const pz = (z - 5.5) / 5.4;
  const pondR = Math.hypot(px, pz);
  if (pondR < 1.35) {
    const basin = 1 - THREE.MathUtils.smoothstep(pondR, 0.32, 1.32);
    h = THREE.MathUtils.lerp(h, WATER_Y - 0.85, basin);
  }

  // Level a crisp railway bed shelf along TRACK_X (25.2) from south edge into the north tunnel (-46..48)
  const td = Math.abs(x - TRACK_X);
  if (td < 5.2 && z > -52 && z < 52) {
    const shelfMask = 1 - THREE.MathUtils.smoothstep(td, 1.6, 5.2);
    h = THREE.MathUtils.lerp(h, TRACK_Y - 0.12, shelfMask);
  }

  return h;
}

/**
 * Builds the sculpted paper-snow terrain, layered cardstock snowdrift banks,
 * and 4 concentric paper-cutout mountain ridges fading into morning fog.
 */
export function makeTerrain(scene) {
  const group = new THREE.Group();
  group.name = 'PaperTerrain';

  // Main snow terrain sheet
  const size = 180;
  const segs = 136;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
  }
  geo.computeVertexNormals();

  // Subtle warm off-white snow with cool blue-tinted lane tracks and pond bank shading
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cSunSnow = new THREE.Color(0xf3eee6); // warm cream cardstock snow (never pure white)
  const cShadowSnow = new THREE.Color(0xdce5f2); // subtle cool snow tint in hollows
  const cLaneSnow = new THREE.Color(0xd4dfee); // slightly compressed pale blue-grey packed snow
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const slope = 1 - norm.getY(i);
    const ld = laneDistAt(x, z);

    cTmp.copy(cSunSnow);
    // Slightly cooler cardstock in deeper hollows
    const hollowMix = THREE.MathUtils.smoothstep(-y, -0.5, 1.0) * 0.55;
    cTmp.lerp(cShadowSnow, hollowMix);

    // Packed lane tint
    const laneMix = (1 - THREE.MathUtils.smoothstep(ld, 0.9, 2.2)) * 0.72;
    cTmp.lerp(cLaneSnow, laneMix);

    // Subtle paper sheet warmth variation
    const nVal = fbm(x * 0.08, z * 0.08, 2) - 0.5;
    cTmp.offsetHSL(0, 0, nVal * 0.03 - slope * 0.04);
    colors.set([cTmp.r, cTmp.g, cTmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = makePaperMaterial(0xffffff, {
    vertexColors: true,
    roughness: 0.92,
    bumpScale: 0.022,
    repeat: 18,
    flatShading: true,
  });

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  group.add(terrainMesh);

  // Layered cut-paper snowdrift banks flanking the lane and foreground
  const driftMat = makePaperMaterial(0xf5f0e8, {
    roughness: 0.9,
    bumpScale: 0.015,
    repeat: 4,
    flatShading: true,
  });
  const driftLipMat = makePaperMaterial(0xfaf6f0, {
    roughness: 0.85,
    flatShading: true,
  });

  const driftSpecs = [
    { x: -3.4, z: 14.5, sx: 2.8, sy: 0.34, sz: 4.5, ry: 0.22 },
    { x: 4.2, z: 12.0, sx: 2.5, sy: 0.3, sz: 4.2, ry: -0.18 },
    { x: -4.1, z: 4.5, sx: 3.1, sy: 0.38, sz: 4.8, ry: 0.14 },
    { x: 4.8, z: -3.5, sx: 3.4, sy: 0.42, sz: 5.2, ry: -0.25 },
    { x: -5.2, z: -9.5, sx: 3.6, sy: 0.45, sz: 5.0, ry: 0.32 },
    { x: 8.5, z: 13.0, sx: 3.8, sy: 0.52, sz: 3.6, ry: -0.4 },
    { x: -9.5, z: 9.0, sx: 4.2, sy: 0.58, sz: 4.4, ry: 0.45 },
  ];

  for (const d of driftSpecs) {
    const moundGeo = new THREE.CylinderGeometry(d.sx * 0.72, d.sx, d.sy, 9, 1);
    moundGeo.scale(1, 1, d.sz / d.sx);
    const mound = new THREE.Mesh(moundGeo, driftMat);
    const baseH = heightAt(d.x, d.z);
    mound.position.set(d.x, baseH + d.sy * 0.22, d.z);
    mound.rotation.y = d.ry;
    mound.castShadow = true;
    mound.receiveShadow = true;
    group.add(mound);

    // Subtle paler cut-paper top sheet slightly offset for layered papercraft look
    const capGeo = new THREE.CylinderGeometry(d.sx * 0.54, d.sx * 0.7, d.sy * 0.28, 9, 1);
    capGeo.scale(1, 1, d.sz / d.sx);
    const cap = new THREE.Mesh(capGeo, driftLipMat);
    cap.position.set(d.x - 0.12, baseH + d.sy * 0.55, d.z - 0.08);
    cap.rotation.y = d.ry + 0.06;
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(cap);
  }

  // Distant layered paper-cutout mountain ridges (4 concentric diorama rings)
  const ridgeConfigs = [
    { radius: 66, height: 11, color: 0xdce4ef, rimColor: 0xeff3f8, freq: 5.5, seed: 1.2 },
    { radius: 86, height: 16, color: 0xcbd7e8, rimColor: 0xe6edf6, freq: 4.5, seed: 3.7 },
    { radius: 108, height: 22, color: 0xbdcbe0, rimColor: 0xdbe4f0, freq: 3.8, seed: 6.4 },
    { radius: 132, height: 28, color: 0xb1c1da, rimColor: 0xd2dced, freq: 3.2, seed: 9.1 },
  ];

  for (const rc of ridgeConfigs) {
    const arcCount = 48;
    const shape = new THREE.Shape();
    const pts = [];
    for (let i = 0; i <= arcCount; i++) {
      const t = i / arcCount;
      const angle = THREE.MathUtils.lerp(-Math.PI * 0.82, Math.PI * 0.82, t);
      const n =
        Math.sin(t * Math.PI * rc.freq + rc.seed) * 0.45 +
        Math.cos(t * Math.PI * rc.freq * 2.1 + rc.seed * 1.7) * 0.25 +
        0.55;
      const peakY = rc.height * (0.45 + Math.max(0, n) * 0.65);
      pts.push({ angle, peakY });
    }

    // Build faceted curved mountain ring strip so it surrounds the background naturally
    const ridgeGeo = new THREE.BufferGeometry();
    const verts = [];
    const rimVerts = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const x0 = Math.sin(p0.angle) * rc.radius;
      const z0 = -Math.cos(p0.angle) * rc.radius;
      const x1 = Math.sin(p1.angle) * rc.radius;
      const z1 = -Math.cos(p1.angle) * rc.radius;
      const yBase = -6;

      // Front vertical/sloped paper face
      verts.push(
        x0, yBase, z0,
        x1, yBase, z1,
        x0, p0.peakY, z0,
        x1, yBase, z1,
        x1, p1.peakY, z1,
        x0, p0.peakY, z0
      );

      // Thin pale cut-paper top rim bevel facing slightly upward/toward camera
      const rimThickness = 0.65;
      const inward = 0.985;
      rimVerts.push(
        x0, p0.peakY, z0,
        x1, p1.peakY, z1,
        x0 * inward, p0.peakY + rimThickness, z0 * inward,
        x1, p1.peakY, z1,
        x1 * inward, p1.peakY + rimThickness, z1 * inward,
        x0 * inward, p0.peakY + rimThickness, z0 * inward
      );
    }

    ridgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    ridgeGeo.computeVertexNormals();
    const ridgeMat = makePaperMaterial(rc.color, {
      roughness: 0.94,
      side: THREE.DoubleSide,
      flatShading: true,
      repeat: 8,
    });
    const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.receiveShadow = false;
    ridgeMesh.castShadow = false;
    group.add(ridgeMesh);

    const rimGeo = new THREE.BufferGeometry();
    rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimVerts, 3));
    rimGeo.computeVertexNormals();
    const rimMat = makePaperMaterial(rc.rimColor, {
      roughness: 0.88,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    group.add(rimMesh);
    void shape;
  }

  scene.add(group);
  return group;
}
