import * as THREE from 'three';
import { makePaperMaterial, makeEmissiveWindowMaterial } from './paperMaterials.js';
import { RAIL_GAUGE } from './train.js';

const CHUNK_LEN = 38;
const CHUNK_COUNT = 7;

/**
 * Endless outside-world paper winter countryside treadmill.
 * The train rides cleanly at (0, 0, 0) while 7 sculpted paper chunks + parallax mountain ridges
 * recycle seamlessly along +Z forever, with zero floating-point drift.
 */
export function makeInfiniteWorld(scene) {
  const group = new THREE.Group();
  group.name = 'InfinitePaperCountryside';
  group.visible = false;

  const snowMat = makePaperMaterial(0xf5f1ea, { roughness: 0.9, flatShading: true });
  const hillSnowMat = makePaperMaterial(0xede7dd, { roughness: 0.91, flatShading: true });
  const ballastMat = makePaperMaterial(0xcbd5e2, { roughness: 0.93, flatShading: true });
  const tieMat = makePaperMaterial(0x634736, { roughness: 0.91, flatShading: true });
  const railMat = makePaperMaterial(0x3a4350, { roughness: 0.45, metalness: 0.25, flatShading: true });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xc2dced,
    emissive: 0x3e5c7a,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.05,
    flatShading: true,
  });
  const trunkMat = makePaperMaterial(0x6b4b38, { roughness: 0.92, flatShading: true });
  const pineMats = [
    makePaperMaterial(0x3b6355, { roughness: 0.9, flatShading: true }),
    makePaperMaterial(0x4d747e, { roughness: 0.9, flatShading: true }),
    makePaperMaterial(0x5e806b, { roughness: 0.9, flatShading: true }),
  ];
  const cabinWalls = [0xc68270, 0xd8b17b, 0x7b93a8, 0xeadfce].map((c) =>
    makePaperMaterial(c, { roughness: 0.89, flatShading: true })
  );
  const roofMat = makePaperMaterial(0x8e4843, { roughness: 0.88, flatShading: true });
  const darkRoofMat = makePaperMaterial(0x3f4b57, { roughness: 0.88, flatShading: true });
  const winGlowMat = makeEmissiveWindowMaterial(0xffca74, 1.85);

  const shared = {
    snowMat,
    hillSnowMat,
    ballastMat,
    tieMat,
    railMat,
    iceMat,
    trunkMat,
    pineMats,
    cabinWalls,
    roofMat,
    darkRoofMat,
    winGlowMat,
  };

  const chunks = [];
  const themes = ['forest', 'river', 'cabin', 'ridge', 'forest', 'cabin', 'river'];

  for (let i = 0; i < CHUNK_COUNT; i++) {
    const chunk = buildScenicChunk(themes[i % themes.length], i, shared);
    chunk.position.z = (i - 4) * CHUNK_LEN;
    group.add(chunk);
    chunks.push(chunk);
  }

  // Far parallax layered paper mountain strips on left and right horizons
  const ridgeBatches = [];
  const ridgeMats = [
    makePaperMaterial(0xdbe3ee, { roughness: 0.94, side: THREE.DoubleSide, flatShading: true }),
    makePaperMaterial(0xc8d5e7, { roughness: 0.94, side: THREE.DoubleSide, flatShading: true }),
  ];

  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 2; layer++) {
      const strip = buildParallaxRidgeStrip(side * (62 + layer * 24), 16 + layer * 8, ridgeMats[layer], layer);
      group.add(strip);
      ridgeBatches.push({ mesh: strip, rate: 0.28 - layer * 0.1 });
    }
  }

  scene.add(group);

  const minZ = -4 * CHUNK_LEN;
  const maxZ = 3 * CHUNK_LEN;

  function reset() {
    for (let i = 0; i < chunks.length; i++) {
      chunks[i].position.z = (i - 4) * CHUNK_LEN;
    }
    for (const rb of ridgeBatches) {
      rb.mesh.position.z = 0;
    }
  }

  function update(dt, speed) {
    const dz = speed * dt;
    for (const chunk of chunks) {
      chunk.position.z += dz;
      if (chunk.position.z > maxZ) {
        chunk.position.z -= CHUNK_COUNT * CHUNK_LEN;
      }
    }
    for (const rb of ridgeBatches) {
      rb.mesh.position.z += dz * rb.rate;
      if (rb.mesh.position.z > 64) {
        rb.mesh.position.z -= 128;
      }
    }
  }

  void minZ;
  return { group, update, reset };
}

function buildScenicChunk(theme, idx, s) {
  const c = new THREE.Group();

  // Ground snow valley sheet (flattened around track corridor x in [-3, 3])
  const groundGeo = new THREE.PlaneGeometry(130, CHUNK_LEN, 24, 8);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.abs(x);
    let y = -0.14;
    if (dist > 2.4) {
      const t = THREE.MathUtils.smoothstep(dist, 2.4, 24);
      const undulate =
        Math.sin(x * 0.14 + idx * 1.7) * 2.2 +
        Math.cos((z + idx * CHUNK_LEN) * 0.16) * 1.4 +
        t * 5.2;
      y += t * Math.max(0.2, undulate);
    }
    if (theme === 'river' && Math.abs(z) < 5.5) {
      const dip = 1 - THREE.MathUtils.smoothstep(Math.abs(z), 1.8, 5.5);
      y = THREE.MathUtils.lerp(y, -1.65, dip);
    }
    pos.setY(i, y);
  }
  groundGeo.computeVertexNormals();

  const ground = new THREE.Mesh(groundGeo, s.snowMat);
  ground.receiveShadow = true;
  c.add(ground);

  // Track ballast / timber trestle over frozen river
  if (theme === 'river') {
    // Frozen river ribbon crossing under tracks
    const river = new THREE.Mesh(new THREE.BoxGeometry(120, 0.18, 8.2), s.iceMat);
    river.position.set(0, -1.25, 0);
    river.receiveShadow = true;
    c.add(river);

    // Timber paper trestle bridge across the river
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 13), s.tieMat);
    deck.position.set(0, -0.15, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    c.add(deck);

    for (const tz of [-4.2, -1.4, 1.4, 4.2]) {
      for (const tx of [-0.9, 0.9]) {
        const bent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.22), s.tieMat);
        bent.position.set(tx, -0.82, tz);
        bent.castShadow = true;
        c.add(bent);
      }
    }

    // Ballast on approaches
    for (const bz of [-12.75, 12.75]) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 12.5), s.ballastMat);
      bed.position.set(0, -0.14, bz);
      bed.receiveShadow = true;
      c.add(bed);
    }
  } else {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, CHUNK_LEN), s.ballastMat);
    bed.position.set(0, -0.14, 0);
    bed.receiveShadow = true;
    c.add(bed);
  }

  // Twin rails & sleepers
  for (const rx of [-RAIL_GAUGE * 0.5, RAIL_GAUGE * 0.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, CHUNK_LEN), s.railMat);
    rail.position.set(rx, 0.04, 0);
    rail.receiveShadow = true;
    c.add(rail);
  }

  const tieCount = 46;
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.07, 0.2), s.tieMat, tieCount);
  ties.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i++) {
    dummy.position.set(0, -0.01, -CHUNK_LEN * 0.5 + (i + 0.5) * (CHUNK_LEN / tieCount));
    dummy.updateMatrix();
    ties.setMatrixAt(i, dummy.matrix);
  }
  ties.instanceMatrix.needsUpdate = true;
  c.add(ties);

  // Telegraph poles along right shoulder for classic rhythm & speed sensation
  for (const pz of [-9.5, 9.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 6), s.tieMat);
    pole.position.set(3.2, 1.7, pz);
    pole.castShadow = true;
    c.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), s.tieMat);
    arm.position.set(3.2, 3.25, pz);
    c.add(arm);
  }

  // Deterministic pseudo-random helper per chunk
  let seed = 104729 + idx * 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Scatter folded-paper snow-capped conifers on both sides of the valley
  // Keep left side clear out to x = -8.2 so Side Chase & Window cameras stay unobstructed
  const treeTotal = theme === 'forest' ? 22 : 14;
  for (let t = 0; t < treeTotal; t++) {
    const side = t % 2 === 0 ? -1 : 1;
    const minOff = side < 0 ? 8.2 : 5.4;
    const tx = side * (minOff + rand() * 32);
    const tz = (rand() - 0.5) * (CHUNK_LEN - 4);
    if (theme === 'river' && Math.abs(tz) < 6.5) continue;

    const ty = estimateChunkHeight(tx, tz, idx, theme);
    const scale = 0.85 + rand() * 1.45;
    const tree = buildChunkPine(scale, s.pineMats[t % 3], s.snowMat, s.trunkMat);
    tree.position.set(tx, ty - 0.15, tz);
    tree.rotation.y = rand() * Math.PI * 2;
    c.add(tree);
  }

  // Theme landmarks: cozy lonely cabins or snowy paper rock bluffs
  if (theme === 'cabin') {
    const side = idx % 2 === 0 ? -1 : 1;
    const cx = side * 12.2;
    const cz = (rand() - 0.5) * 10;
    const cy = estimateChunkHeight(cx, cz, idx, theme);
    const cabin = buildTracksideCabin(
      s.cabinWalls[idx % s.cabinWalls.length],
      idx % 2 === 0 ? s.roofMat : s.darkRoofMat,
      s.snowMat,
      s.winGlowMat
    );
    cabin.position.set(cx, cy, cz);
    cabin.rotation.y = side > 0 ? -1.35 : 1.35;
    c.add(cabin);
  } else if (theme === 'ridge') {
    for (const side of [-1, 1]) {
      const bluff = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, 7.5, 6), s.hillSnowMat);
      bluff.position.set(side * 16, 2.2, (rand() - 0.5) * 14);
      bluff.castShadow = true;
      bluff.receiveShadow = true;
      c.add(bluff);
    }
  }

  return c;
}

function estimateChunkHeight(x, z, idx, theme) {
  const dist = Math.abs(x);
  if (dist <= 2.4) return -0.14;
  const t = THREE.MathUtils.smoothstep(dist, 2.4, 24);
  const undulate =
    Math.sin(x * 0.14 + idx * 1.7) * 2.2 +
    Math.cos((z + idx * CHUNK_LEN) * 0.16) * 1.4 +
    t * 5.2;
  let y = -0.14 + t * Math.max(0.2, undulate);
  if (theme === 'river' && Math.abs(z) < 5.5) {
    const dip = 1 - THREE.MathUtils.smoothstep(Math.abs(z), 1.8, 5.5);
    y = THREE.MathUtils.lerp(y, -1.65, dip);
  }
  return y;
}

function buildChunkPine(scale, foliageMat, snowMat, trunkMat) {
  const tree = new THREE.Group();
  const trunkH = 1.2 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.2 * scale, trunkH, 6), trunkMat);
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  tree.add(trunk);

  let cy = trunkH * 0.65;
  for (let i = 0; i < 4; i++) {
    const frac = i / 4;
    const rad = (1.45 - frac * 0.85) * scale;
    const h = (1.35 - frac * 0.3) * scale;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), foliageMat);
    cone.position.y = cy + h * 0.5;
    cone.castShadow = true;
    tree.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.68, h * 0.5, 7), snowMat);
    cap.position.y = cy + h * 0.78;
    tree.add(cap);

    cy += h * 0.58;
  }
  return tree;
}

function buildTracksideCabin(wallMat, roofMat, snowMat, winMat) {
  const g = new THREE.Group();
  const found = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 3.2), roofMat);
  found.position.y = -0.5;
  g.add(found);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.3, 3.0), wallMat);
  body.position.y = 1.15;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const peak = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 4), roofMat);
  peak.rotation.y = Math.PI / 4;
  peak.position.y = 3.05;
  peak.castShadow = true;
  g.add(peak);

  const peakSnow = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.35, 4), snowMat);
  peakSnow.rotation.y = Math.PI / 4;
  peakSnow.position.y = 3.22;
  g.add(peakSnow);

  for (const wx of [-0.9, 0.9]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.08), winMat);
    win.position.set(wx, 1.25, 1.52);
    g.add(win);
  }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 0.45), roofMat);
  chim.position.set(0.8, 3.2, -0.4);
  g.add(chim);

  return g;
}

function buildParallaxRidgeStrip(xPos, maxH, mat, seed) {
  const segs = 36;
  const totalLen = 256;
  const verts = [];
  for (let i = 0; i < segs; i++) {
    const z0 = -totalLen * 0.5 + (i / segs) * totalLen;
    const z1 = -totalLen * 0.5 + ((i + 1) / segs) * totalLen;
    const h0 = maxH * (0.45 + 0.55 * Math.abs(Math.sin(i * 0.65 + seed * 2.1)));
    const h1 = maxH * (0.45 + 0.55 * Math.abs(Math.sin((i + 1) * 0.65 + seed * 2.1)));
    verts.push(
      xPos, -4, z0,
      xPos, -4, z1,
      xPos, h0, z0,
      xPos, -4, z1,
      xPos, h1, z1,
      xPos, h0, z0
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}
