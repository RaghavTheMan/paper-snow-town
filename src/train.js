import * as THREE from 'three';
import { TRACK_X, TRACK_Y } from './terrain.js';
import { makePaperMaterial, makeEmissiveWindowMaterial } from './paperMaterials.js';

export const RAIL_GAUGE = 1.1;
export const STATION_Z = 4.5;

/**
 * Builds the town's railway embankment, wooden sleepers, twin rails,
 * Paper Snow Station platform at (TRACK_X - 2.3, TRACK_Y, STATION_Z),
 * and the northern stone-paper tunnel portal at z = -44.
 */
export function makeTownStationTrack(parent) {
  const group = new THREE.Group();
  group.name = 'TownStationTrack';

  const ballastMat = makePaperMaterial(0xcbd5e2, { roughness: 0.93, flatShading: true });
  const tieMat = makePaperMaterial(0x634736, { roughness: 0.91, flatShading: true });
  const railMat = makePaperMaterial(0x3a4350, { roughness: 0.45, metalness: 0.25, flatShading: true });
  const snowMat = makePaperMaterial(0xf5f1ea, { roughness: 0.89, flatShading: true });
  const woodMat = makePaperMaterial(0x7c5a43, { roughness: 0.89, flatShading: true });
  const trimMat = makePaperMaterial(0xf2ece2, { roughness: 0.86, flatShading: true });
  const roofMat = makePaperMaterial(0x8e4843, { roughness: 0.88, flatShading: true });
  const stoneMat = makePaperMaterial(0x8893a3, { roughness: 0.92, flatShading: true });
  const lanternGlowMat = makeEmissiveWindowMaterial(0xffcf7a, 2.2);

  const zMin = -46;
  const zMax = 46;
  const length = zMax - zMin;
  const zMid = (zMin + zMax) * 0.5;

  // Raised snow-dusted ballast bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, length), ballastMat);
  bed.position.set(TRACK_X, TRACK_Y - 0.14, zMid);
  bed.receiveShadow = true;
  group.add(bed);

  // Twin steel-paper rails
  for (const rx of [-RAIL_GAUGE * 0.5, RAIL_GAUGE * 0.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, length), railMat);
    rail.position.set(TRACK_X + rx, TRACK_Y + 0.04, zMid);
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Instanced sleepers for crisp performance
  const tieCount = 115;
  const tieGeo = new THREE.BoxGeometry(1.75, 0.07, 0.2);
  const ties = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);
  ties.receiveShadow = true;
  ties.castShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i++) {
    const tz = THREE.MathUtils.lerp(zMin + 0.5, zMax - 0.5, i / (tieCount - 1));
    dummy.position.set(TRACK_X, TRACK_Y - 0.01, tz);
    dummy.updateMatrix();
    ties.setMatrixAt(i, dummy.matrix);
  }
  ties.instanceMatrix.needsUpdate = true;
  group.add(ties);

  // Paper Snow Station Platform on the town side (left of track)
  const st = new THREE.Group();
  st.position.set(TRACK_X - 2.35, TRACK_Y, STATION_Z);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 9.6), stoneMat);
  deck.position.y = 0.16;
  deck.receiveShadow = true;
  deck.castShadow = true;
  st.add(deck);

  const deckSnow = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 9.4), snowMat);
  deckSnow.position.y = 0.39;
  deckSnow.receiveShadow = true;
  st.add(deckSnow);

  // Platform canopy posts & pitched roof
  for (const pz of [-3.2, 0, 3.2]) {
    for (const px of [-0.75, 0.75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), trimMat);
      post.position.set(px, 1.48, pz);
      post.castShadow = true;
      st.add(post);
    }
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 8.2), roofMat);
  canopy.position.set(0.05, 2.62, 0);
  canopy.rotation.z = -0.14;
  canopy.castShadow = true;
  st.add(canopy);

  const canopySnow = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.14, 8.3), snowMat);
  canopySnow.position.set(0.05, 2.74, 0);
  canopySnow.rotation.z = -0.14;
  canopySnow.castShadow = true;
  canopySnow.receiveShadow = true;
  st.add(canopySnow);

  // Station warm hanging lanterns + point light
  for (const lz of [-2.4, 2.4]) {
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 6), lanternGlowMat);
    lantern.position.set(0.82, 2.32, lz);
    st.add(lantern);
  }
  const stLight = new THREE.PointLight(0xffb85e, 1.65, 11, 1.8);
  stLight.position.set(0.9, 2.2, 0);
  st.add(stLight);

  // Waiting bench on platform
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.6), woodMat);
  benchSeat.position.set(-0.25, 0.74, 0);
  benchSeat.castShadow = true;
  st.add(benchSeat);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.6), woodMat);
  benchBack.position.set(-0.5, 0.98, 0);
  st.add(benchBack);
  for (const bz of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.08), railMat);
    leg.position.set(-0.25, 0.54, bz);
    st.add(leg);
  }

  group.add(st);

  // Northern Stone-Paper Tunnel Portal at z = -44
  const portal = buildTunnelPortal(stoneMat, snowMat, railMat);
  portal.position.set(TRACK_X, TRACK_Y, -44);
  group.add(portal);

  parent.add(group);
  return group;
}

function buildTunnelPortal(stoneMat, snowMat, darkMat) {
  const p = new THREE.Group();

  // Left and right stone piers
  for (const sx of [-1.85, 1.85]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.8, 3.2), stoneMat);
    pier.position.set(sx, 1.8, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    p.add(pier);
  }

  // Lintel arch & keystone block
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.35, 3.2), stoneMat);
  lintel.position.set(0, 3.9, 0);
  lintel.castShadow = true;
  p.add(lintel);

  // Dark interior tunnel box so exit reads deep & mysterious
  const inner = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.3, 3.1), darkMat);
  inner.position.set(0, 1.65, -0.2);
  p.add(inner);

  // Draped folded-paper snow mound crowning the tunnel hill
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.2, 2.2, 8), snowMat);
  cap.scale.set(1.25, 1, 1.15);
  cap.position.set(0, 5.1, -0.4);
  cap.castShadow = true;
  cap.receiveShadow = true;
  p.add(cap);

  return p;
}

/**
 * Builds the procedural folded-paper steam train (Locomotive + Coal Tender + 2 Passenger Coaches)
 * with spinning wheels, animated side rods, glowing headlamp & coach windows, and curled paper steam.
 * Forward direction is local -Z.
 */
export function makePaperTrain(scene) {
  const root = new THREE.Group();
  root.name = 'PaperSteamTrain';

  const redMat = makePaperMaterial(0xa33d37, { roughness: 0.85, flatShading: true });
  const darkSlateMat = makePaperMaterial(0x343d49, { roughness: 0.87, flatShading: true });
  const brassMat = makePaperMaterial(0xd8a84e, { roughness: 0.5, metalness: 0.25, flatShading: true });
  const greenCoachMat = makePaperMaterial(0x395c50, { roughness: 0.87, flatShading: true });
  const blueCoachMat = makePaperMaterial(0x476078, { roughness: 0.87, flatShading: true });
  const creamMat = makePaperMaterial(0xf2ebe0, { roughness: 0.88, flatShading: true });
  const snowMat = makePaperMaterial(0xf6f2eb, { roughness: 0.9, flatShading: true });
  const coalMat = makePaperMaterial(0x282d35, { roughness: 0.95, flatShading: true });
  const winGlowMat = makeEmissiveWindowMaterial(0xffcb74, 1.85);
  const headGlowMat = makeEmissiveWindowMaterial(0xfff0be, 2.5);

  const wheels = [];
  const rods = [];

  const addWheelPair = (parent, zPos, radius) => {
    const axleGroup = new THREE.Group();
    axleGroup.position.set(0, radius + 0.08, zPos);

    for (const sx of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.1, 12),
        darkSlateMat
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.x = sx * (RAIL_GAUGE * 0.5);
      wheel.castShadow = true;
      axleGroup.add(wheel);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.35, radius * 0.35, 0.13, 6),
        brassMat
      );
      hub.rotation.z = Math.PI / 2;
      hub.position.x = sx * (RAIL_GAUGE * 0.5);
      axleGroup.add(hub);
    }

    parent.add(axleGroup);
    wheels.push({ mesh: axleGroup, radius });
    return axleGroup;
  };

  // --- 1. LOCOMOTIVE (centered around z = -3.8 to 0) ---
  const loco = new THREE.Group();

  // Chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 4.3), darkSlateMat);
  chassis.position.set(0, 0.56, -1.9);
  chassis.castShadow = true;
  loco.add(chassis);

  // Snow-dusted cowcatcher plow at front (-Z)
  const plow = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.85, 4), redMat);
  plow.rotation.x = -Math.PI / 2;
  plow.rotation.z = Math.PI / 4;
  plow.scale.set(1, 0.72, 1);
  plow.position.set(0, 0.42, -4.32);
  plow.castShadow = true;
  loco.add(plow);

  // Boiler cylinder + brass bands
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 2.55, 10), darkSlateMat);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 1.24, -2.55);
  boiler.castShadow = true;
  loco.add(boiler);

  for (const bz of [-3.3, -2.55, -1.8]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.605, 0.605, 0.08, 10), brassMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 1.24, bz);
    loco.add(band);
  }

  // Steam dome + flared smokestack
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.36, 8), brassMat);
  dome.position.set(0, 1.88, -2.35);
  loco.add(dome);

  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 0.72, 8), darkSlateMat);
  stack.position.set(0, 2.04, -3.45);
  stack.castShadow = true;
  loco.add(stack);

  const stackRim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.1, 8), brassMat);
  stackRim.position.set(0, 2.38, -3.45);
  loco.add(stackRim);

  const chimneyAnchor = new THREE.Object3D();
  chimneyAnchor.position.set(0, 2.5, -3.45);
  loco.add(chimneyAnchor);

  // Headlamp & warm rail beam
  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 8), brassMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 1.62, -3.88);
  loco.add(lampHousing);

  const lampLens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8), headGlowMat);
  lampLens.rotation.x = Math.PI / 2;
  lampLens.position.set(0, 1.62, -4.0);
  loco.add(lampLens);

  const headLight = new THREE.SpotLight(0xffe19e, 3.8, 22, Math.PI * 0.22, 0.6, 1.4);
  headLight.position.set(0, 1.62, -4.05);
  headLight.target.position.set(0, 0.1, -13);
  loco.add(headLight, headLight.target);

  // Cozy cab with glowing windows and snow-blanketed roof
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.48, 1.35), redMat);
  cab.position.set(0, 1.42, -0.68);
  cab.castShadow = true;
  cab.receiveShadow = true;
  loco.add(cab);

  for (const sx of [-0.77, 0.77]) {
    const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.66), winGlowMat);
    cWin.position.set(sx, 1.62, -0.68);
    loco.add(cWin);
  }

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 1.65), darkSlateMat);
  cabRoof.position.set(0, 2.22, -0.68);
  cabRoof.castShadow = true;
  loco.add(cabRoof);

  const cabSnow = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.68), snowMat);
  cabSnow.position.set(0, 2.33, -0.68);
  cabSnow.receiveShadow = true;
  loco.add(cabSnow);

  // Drive wheels & pilot wheel + side connecting rods
  addWheelPair(loco, -3.45, 0.26);
  addWheelPair(loco, -2.35, 0.36);
  addWheelPair(loco, -1.25, 0.36);

  for (const sx of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.32), brassMat);
    rod.position.set(sx * (RAIL_GAUGE * 0.5 + 0.08), 0.44, -1.8);
    loco.add(rod);
    rods.push({ mesh: rod, side: sx, baseY: 0.44, baseZ: -1.8 });
  }

  root.add(loco);

  // --- 2. COAL TENDER (z = 0.55 to 2.95) ---
  const tender = new THREE.Group();
  tender.position.set(0, 0, 1.75);

  const tBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 2.3), darkSlateMat);
  tBase.position.y = 0.52;
  tBase.castShadow = true;
  tender.add(tBase);

  const tBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.92, 2.15), darkSlateMat);
  tBody.position.y = 1.08;
  tBody.castShadow = true;
  tender.add(tBody);

  const tTrim = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.1, 2.22), redMat);
  tTrim.position.y = 1.54;
  tender.add(tTrim);

  // Faceted coal heap dusted with snow
  for (let i = 0; i < 6; i++) {
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), coalMat);
    chunk.position.set(((i % 2) - 0.5) * 0.38, 1.58 + (i % 3) * 0.06, -0.55 + i * 0.22);
    tender.add(chunk);
  }
  const coalSnow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.5), snowMat);
  coalSnow.position.set(0, 1.72, 0.05);
  tender.add(coalSnow);

  addWheelPair(tender, -0.68, 0.25);
  addWheelPair(tender, 0.68, 0.25);
  root.add(tender);

  // --- 3. TWO PASSENGER COACHES ---
  const buildCoach = (zCenter, bodyMat) => {
    const c = new THREE.Group();
    c.position.set(0, 0, zCenter);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 4.45), darkSlateMat);
    frame.position.y = 0.52;
    frame.castShadow = true;
    c.add(frame);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.32, 3.85), bodyMat);
    body.position.y = 1.28;
    body.castShadow = true;
    body.receiveShadow = true;
    c.add(body);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 3.88), creamMat);
    belt.position.y = 0.96;
    c.add(belt);

    // 4 glowing cutout windows per side
    for (let w = 0; w < 4; w++) {
      const wz = -1.26 + w * 0.84;
      for (const sx of [-0.74, 0.74]) {
        const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.56), creamMat);
        wFrame.position.set(sx, 1.42, wz);
        c.add(wFrame);

        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.44), winGlowMat);
        glass.position.set(sx, 1.42, wz);
        c.add(glass);
      }
    }

    // Arched paper roof + thick overhanging white snow sheet
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 4.4, 8, 1, false, 0, Math.PI), darkSlateMat);
    roof.rotation.z = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.scale.set(0.45, 1, 1);
    roof.position.y = 1.94;
    roof.castShadow = true;
    c.add(roof);

    const roofSnow = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 4.44, 8, 1, false, 0, Math.PI), snowMat);
    roofSnow.rotation.z = Math.PI / 2;
    roofSnow.rotation.y = Math.PI / 2;
    roofSnow.scale.set(0.42, 1, 1);
    roofSnow.position.y = 2.02;
    roofSnow.castShadow = true;
    roofSnow.receiveShadow = true;
    c.add(roofSnow);

    addWheelPair(c, -1.55, 0.25);
    addWheelPair(c, 1.55, 0.25);

    // Subtle warm spill light from coach windows onto snow
    const coachGlow = new THREE.PointLight(0xffb85e, 1.15, 7.5, 1.9);
    coachGlow.position.set(-1.3, 1.4, 0);
    c.add(coachGlow);

    return c;
  };

  root.add(buildCoach(5.4, greenCoachMat));
  root.add(buildCoach(10.2, blueCoachMat));

  // --- 4. CURLED PAPER STEAM PLUME ---
  const steamGroup = new THREE.Group();
  root.add(steamGroup);

  const steamGeo = buildCurledSteamPuffGeo();
  const steamBaseMat = makePaperMaterial(0xf7f3ec, {
    roughness: 0.9,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    flatShading: true,
    emissive: 0xe6ecf5,
    emissiveIntensity: 0.48,
  });

  const puffs = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(steamGeo, steamBaseMat.clone());
    m.userData = {
      phase: i / 16,
      wobble: i * 1.1,
    };
    steamGroup.add(m);
    puffs.push(m);
  }

  scene.add(root);

  let wheelAngle = 0;
  let simTime = 0;

  /**
   * Updates wheel rotation, side rod motion, subtle rail sway, and trailing paper steam.
   * @param {number} dt Scaled frame delta in seconds
   * @param {number} speed Forward speed in world units/sec
   */
  function update(dt, speed) {
    simTime += dt;

    for (const w of wheels) {
      w.mesh.rotation.x -= (speed * dt) / w.radius;
    }

    wheelAngle += (speed * dt) / 0.36;
    const crankR = 0.14;
    for (const r of rods) {
      r.mesh.position.y = r.baseY + Math.sin(wheelAngle) * crankR;
      r.mesh.position.z = r.baseZ + Math.cos(wheelAngle) * crankR;
    }

    // Gentle rhythmic rail rock proportional to speed
    const moveFactor = THREE.MathUtils.clamp(speed / 12, 0, 1);
    loco.rotation.z = Math.sin(simTime * 5.2) * 0.012 * moveFactor;

    // Update curled paper steam puffs trailing back along +Z as speed rises
    const origin = chimneyAnchor.position;
    const plumeRate = 0.55 + moveFactor * 0.95;
    for (const p of puffs) {
      const t = (p.userData.phase + simTime * plumeRate) % 1;
      const trailZ = t * (1.2 + speed * 0.92);
      const riseY = t * (3.6 - moveFactor * 1.1) + Math.sin(t * Math.PI) * 0.5;
      const swayX = Math.sin(simTime * 2.2 + p.userData.wobble) * (0.14 + t * 0.35);

      p.position.set(origin.x + swayX, origin.y + riseY, origin.z + trailZ);
      p.rotation.set(t * 2.4, simTime * 1.6 + p.userData.wobble, t * 1.5);
      const scale = 0.38 + Math.sin(t * Math.PI) * (0.95 + moveFactor * 0.75);
      p.scale.setScalar(scale);
      p.material.opacity = Math.sin(t * Math.PI) * 0.88;
    }
  }

  return { root, update };
}

function buildCurledSteamPuffGeo() {
  const pts = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI * 2.2;
    const r = 0.1 + t * 0.18;
    pts.push(new THREE.Vector3(Math.cos(ang) * r, t * 0.45, Math.sin(ang) * r));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.11, 5, false);
  geo.scale(1.15, 0.9, 0.75);
  return geo;
}
