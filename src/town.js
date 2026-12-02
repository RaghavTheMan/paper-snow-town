import * as THREE from 'three';
import { heightAt } from './terrain.js';
import { makePaperMaterial, makeEmissiveWindowMaterial } from './paperMaterials.js';

/**
 * Handcrafted folded-paper cottages, Village Bakery, and Hillside Bell-Chapel.
 * Every building has a deep foundation skirt (-0.85m below terrain) so nothing ever floats,
 * crisp folded roofs with thick overhanging paper snow blankets, recessed glowing windows,
 * porches, and real warm PointLight spill on nearby blue-shadowed snow.
 */
export function makeTown(scene) {
  const group = new THREE.Group();
  group.name = 'PaperTown';

  const snowMat = makePaperMaterial(0xf5f1ea, { roughness: 0.89, flatShading: true });
  const trimMat = makePaperMaterial(0xf2ece2, { roughness: 0.86, flatShading: true });
  const foundationMat = makePaperMaterial(0x7c8594, { roughness: 0.93, flatShading: true });
  const brickMat = makePaperMaterial(0xa45448, { roughness: 0.91, flatShading: true });
  const darkSlateMat = makePaperMaterial(0x3e4754, { roughness: 0.9, flatShading: true });

  const chimneys = [];
  let bakerySign = null;

  // Village layout flanking the winding lane (avoiding lane & pond)
  const cottages = [
    // Foreground left cottage (featured in `hero` and `ground` close-up)
    {
      name: 'ForegroundCottage',
      x: -5.8,
      z: 9.2,
      rotY: 1.25,
      w: 4.1,
      d: 3.4,
      h: 2.6,
      wallColor: 0xeadfce, // warm cream cardstock
      roofColor: 0x8e4843, // deep barn red roof
      doorColor: 0x3b6357,
      porch: true,
      hasLight: true,
      winIntensity: 1.85,
    },
    // Foreground-mid right Village Bakery (featured in `hero` & `motion`)
    {
      name: 'Bakery',
      x: 5.5,
      z: 1.5,
      rotY: -1.45,
      w: 4.4,
      d: 3.6,
      h: 2.8,
      wallColor: 0xd8b17b, // warm honey ochre
      roofColor: 0x45505e, // charcoal slate
      doorColor: 0x8d453b,
      porch: true,
      bakery: true,
      hasLight: true,
      winIntensity: 2.0,
    },
    // Mid-left cozy rose-terracotta cottage
    {
      name: 'TerracottaCottage',
      x: -6.4,
      z: 0.8,
      rotY: 1.38,
      w: 3.8,
      d: 3.2,
      h: 2.45,
      wallColor: 0xc68270, // dusty terracotta
      roofColor: 0x39504a, // muted pine roof
      doorColor: 0xefe5d6,
      porch: true,
      hasLight: true,
      winIntensity: 1.65,
    },
    // Mid-right slate-blue gable house facing lane
    {
      name: 'BlueCottage',
      x: 4.8,
      z: -7.5,
      rotY: -1.68,
      w: 3.9,
      d: 3.3,
      h: 2.65,
      wallColor: 0x7b93a8, // faded slate blue
      roofColor: 0x4b5260,
      doorColor: 0xd49d5a,
      porch: true,
      hasLight: true,
      winIntensity: 1.75,
    },
    // Mid-left sage-grey house further up the lane
    {
      name: 'SageCottage',
      x: -7.4,
      z: -8.5,
      rotY: 1.15,
      w: 3.6,
      d: 3.1,
      h: 2.4,
      wallColor: 0x99a89d,
      roofColor: 0x874540,
      doorColor: 0x475563,
      porch: false,
      hasLight: false,
      winIntensity: 1.5,
    },
    // Upper lane warm brick-paper cottage
    {
      name: 'UpperBrickCottage',
      x: 3.4,
      z: -15.5,
      rotY: -2.15,
      w: 3.7,
      d: 3.2,
      h: 2.5,
      wallColor: 0xb96c5b,
      roofColor: 0x3f4b57,
      doorColor: 0xeae0cf,
      porch: true,
      hasLight: false,
      winIntensity: 1.7,
    },
    // Pondside east cottage (seen in `wide` and `away`)
    {
      name: 'PondCottage',
      x: 19.2,
      z: -2.2,
      rotY: -1.95,
      w: 3.6,
      d: 3.0,
      h: 2.35,
      wallColor: 0xe6dac7,
      roofColor: 0x3c524b,
      doorColor: 0x8e4843,
      porch: false,
      hasLight: false,
      winIntensity: 1.6,
    },
    // South-west nestled cottage
    {
      name: 'WestHillCottage',
      x: -11.5,
      z: 10.5,
      rotY: 0.85,
      w: 3.5,
      d: 3.0,
      h: 2.3,
      wallColor: 0xd4ad76,
      roofColor: 0x46515e,
      doorColor: 0x3b6357,
      porch: false,
      hasLight: false,
      winIntensity: 1.45,
    },
    // North-west backdrop cottage
    {
      name: 'NorthWestCottage',
      x: -12.6,
      z: -15.2,
      rotY: 0.72,
      w: 3.5,
      d: 3.1,
      h: 2.35,
      wallColor: 0x8299ab,
      roofColor: 0x8a4742,
      doorColor: 0xf0e7d8,
      porch: false,
      hasLight: false,
      winIntensity: 1.4,
    },
  ];

  for (const cfg of cottages) {
    const built = buildCottage(cfg, { snowMat, trimMat, foundationMat, brickMat, darkSlateMat });
    const groundY = heightAt(cfg.x, cfg.z);
    built.root.position.set(cfg.x, groundY, cfg.z);
    built.root.rotation.y = cfg.rotY;
    group.add(built.root);

    if (built.chimneyWorldObj) {
      chimneys.push(built.chimneyWorldObj);
    }
    if (built.bakerySign) {
      bakerySign = built.bakerySign;
    }
  }

  // Hero Hillside Landmark: Folded-Paper Bell-Chapel at (-5.5, -18.5)
  const chapel = buildBellChapel({ snowMat, trimMat, foundationMat, darkSlateMat });
  const chapelY = heightAt(-5.5, -18.5);
  chapel.root.position.set(-5.5, chapelY, -18.5);
  chapel.root.rotation.y = 0.34;
  group.add(chapel.root);

  scene.add(group);
  return { group, chimneys, bakerySign };
}

function buildCottage(cfg, shared) {
  const { snowMat, trimMat, foundationMat, brickMat, darkSlateMat } = shared;
  const root = new THREE.Group();
  root.name = cfg.name;

  const { w, d, h, wallColor, roofColor, doorColor, porch, bakery, hasLight, winIntensity } = cfg;
  const wallMat = makePaperMaterial(wallColor, { roughness: 0.89, flatShading: true });
  const roofMat = makePaperMaterial(roofColor, { roughness: 0.88, flatShading: true });
  const doorMat = makePaperMaterial(doorColor, { roughness: 0.87, flatShading: true });
  const winMat = makeEmissiveWindowMaterial(0xffc975, winIntensity);

  // Deep foundation skirt so zero edges ever float on hillside slopes
  const foundH = 1.05;
  const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, foundH, d + 0.16), foundationMat);
  found.position.y = -0.45;
  found.receiveShadow = true;
  found.castShadow = true;
  root.add(found);

  // Main folded paper house body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Corner paper trim pilasters for crisp handmade detail
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.02, 0.14), trimMat);
      pil.position.set(sx * (w * 0.5 - 0.02), h * 0.5, sz * (d * 0.5 - 0.02));
      pil.castShadow = true;
      root.add(pil);
    }
  }

  // Gable end triangles (+Z front and -Z back) built as an explicit prism with outward normals
  const roofPeakH = 1.45;
  const gableGeo = buildGablePrismGeo(w, roofPeakH, d);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.position.y = h;
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  root.add(gableMesh);

  // Pitched folded-paper roof panels + overhanging thick snow blanket
  const halfSpan = w * 0.5 + 0.36;
  const slopeLen = Math.hypot(halfSpan, roofPeakH + 0.12);
  const slopeAngle = Math.atan2(roofPeakH + 0.12, halfSpan);
  const roofDepth = d + 0.65;

  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.12, roofDepth), roofMat);
    panel.position.set(side * halfSpan * 0.5, h + (roofPeakH + 0.12) * 0.5 - 0.04, 0);
    panel.rotation.z = -side * slopeAngle;
    panel.castShadow = true;
    panel.receiveShadow = true;
    root.add(panel);

    // Thick folded cardstock snow sheet draping over roof
    const snowPanel = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.08, 0.16, roofDepth + 0.08),
      snowMat
    );
    snowPanel.position.set(side * halfSpan * 0.5, h + (roofPeakH + 0.12) * 0.5 + 0.09, 0);
    snowPanel.rotation.z = -side * slopeAngle;
    snowPanel.castShadow = true;
    snowPanel.receiveShadow = true;
    root.add(snowPanel);

    // Scalloped paper snow overhang along eave
    const eaveCount = 6;
    for (let e = 0; e < eaveCount; e++) {
      const ez = THREE.MathUtils.lerp(-roofDepth * 0.43, roofDepth * 0.43, e / (eaveCount - 1));
      const scallop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 6), snowMat);
      scallop.rotation.z = Math.PI / 2;
      scallop.position.set(side * (halfSpan - 0.04), h - 0.08, ez);
      root.add(scallop);
    }
  }

  // Ridge snow cap strip along peak
  const ridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, roofDepth + 0.1, 5), snowMat);
  ridgeCap.rotation.x = Math.PI / 2;
  ridgeCap.position.set(0, h + roofPeakH + 0.18, 0);
  root.add(ridgeCap);

  // Brick-paper chimney with snow collar
  const chimX = w * 0.24;
  const chimZ = -d * 0.16;
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.55, 0.54), brickMat);
  chim.position.set(chimX, h + roofPeakH * 0.72, chimZ);
  chim.castShadow = true;
  chim.receiveShadow = true;
  root.add(chim);

  const chimRim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.66), trimMat);
  chimRim.position.set(chimX, h + roofPeakH * 0.72 + 0.78, chimZ);
  root.add(chimRim);

  const chimSnow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.62), snowMat);
  chimSnow.position.set(chimX, h + roofPeakH * 0.72 + 0.87, chimZ);
  root.add(chimSnow);

  // Invisible anchor at chimney top for curled paper smoke
  const chimneyTop = new THREE.Object3D();
  chimneyTop.position.set(chimX, h + roofPeakH * 0.72 + 0.94, chimZ);
  root.add(chimneyTop);

  // Front door (+Z)
  const doorW = 0.76;
  const doorH = 1.48;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.16, doorH + 0.1, 0.12), trimMat);
  doorFrame.position.set(0, doorH * 0.5 + 0.06, d * 0.5 + 0.02);
  root.add(doorFrame);

  const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.1), doorMat);
  door.position.set(0, doorH * 0.5 + 0.06, d * 0.5 + 0.05);
  root.add(door);

  // Tiny glowing door pane + golden paper knob
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.04), winMat);
  doorGlass.position.set(0, doorH * 0.72, d * 0.5 + 0.1);
  root.add(doorGlass);

  // Glowing cutout windows on front, sides, and attic gable
  const addWindow = (wx, wy, wz, rotY, ww = 0.72, wh = 0.82) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.14, wh + 0.14, 0.09), trimMat);
    wg.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.06), winMat);
    glass.position.z = 0.03;
    wg.add(glass);

    // Cross mullions
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.055, wh + 0.02, 0.08), trimMat);
    mullV.position.z = 0.05;
    wg.add(mullV);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.02, 0.055, 0.08), trimMat);
    mullH.position.z = 0.05;
    wg.add(mullH);

    // Snow cushion on window sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.24, 0.1, 0.2), snowMat);
    sill.position.set(0, -wh * 0.5 - 0.06, 0.09);
    wg.add(sill);

    root.add(wg);
  };

  // Front windows flanking door
  addWindow(-w * 0.28, h * 0.52, d * 0.5 + 0.03, 0);
  addWindow(w * 0.28, h * 0.52, d * 0.5 + 0.03, 0);

  // Attic circular glowing window
  const atticRing = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 10), trimMat);
  atticRing.rotation.x = Math.PI / 2;
  atticRing.position.set(0, h + roofPeakH * 0.45, d * 0.5 + 0.03);
  root.add(atticRing);

  const atticGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 10), winMat);
  atticGlow.rotation.x = Math.PI / 2;
  atticGlow.position.set(0, h + roofPeakH * 0.45, d * 0.5 + 0.06);
  root.add(atticGlow);

  // Side windows
  addWindow(w * 0.5 + 0.03, h * 0.54, 0, Math.PI / 2, 0.76, 0.84);
  addWindow(-w * 0.5 - 0.03, h * 0.54, 0, -Math.PI / 2, 0.76, 0.84);

  // Optional front porch with snow roof, columns, and step
  if (porch) {
    const pDepth = 1.15;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.18, pDepth), foundationMat);
    deck.position.set(0, 0.06, d * 0.5 + pDepth * 0.5);
    deck.receiveShadow = true;
    deck.castShadow = true;
    root.add(deck);

    const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.42), trimMat);
    step.position.set(0, -0.02, d * 0.5 + pDepth + 0.18);
    step.receiveShadow = true;
    root.add(step);

    // Porch posts
    for (const px of [-w * 0.4, -0.7, 0.7, w * 0.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, h * 0.72, 0.11), trimMat);
      post.position.set(px, h * 0.36 + 0.1, d * 0.5 + pDepth - 0.12);
      post.castShadow = true;
      root.add(post);
    }

    // Sloped porch roof + snow top
    const pRoof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.1, pDepth + 0.35), roofMat);
    pRoof.position.set(0, h * 0.74, d * 0.5 + pDepth * 0.52);
    pRoof.rotation.x = 0.22;
    pRoof.castShadow = true;
    root.add(pRoof);

    const pSnow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.12, pDepth + 0.38), snowMat);
    pSnow.position.set(0, h * 0.74 + 0.09, d * 0.5 + pDepth * 0.52);
    pSnow.rotation.x = 0.22;
    pSnow.castShadow = true;
    pSnow.receiveShadow = true;
    root.add(pSnow);
  }

  // Bakery striped paper awning + hanging signboard
  let bakerySign = null;
  if (bakery) {
    const redStripeMat = makePaperMaterial(0xb4463c, { roughness: 0.88, flatShading: true });
    const creamStripeMat = makePaperMaterial(0xf5efe4, { roughness: 0.88, flatShading: true });
    const stripeCount = 7;
    const awningW = w * 0.76;
    const sw = awningW / stripeCount;
    for (let s = 0; s < stripeCount; s++) {
      const st = new THREE.Mesh(
        new THREE.BoxGeometry(sw, 0.08, 0.78),
        s % 2 === 0 ? redStripeMat : creamStripeMat
      );
      st.position.set(-awningW * 0.5 + sw * (s + 0.5), h * 0.72, d * 0.5 + 1.25);
      st.rotation.x = 0.42;
      st.castShadow = true;
      root.add(st);
    }

    // Hanging signboard bracket on side facing lane
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.8), darkSlateMat);
    arm.position.set(-w * 0.45, h * 0.68, d * 0.5 + 1.18);
    root.add(arm);

    const signPivot = new THREE.Group();
    signPivot.position.set(-w * 0.45, h * 0.66, d * 0.5 + 1.48);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.64), trimMat);
    board.position.y = -0.26;
    board.castShadow = true;
    signPivot.add(board);

    const pretzelBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 8), doorMat);
    pretzelBadge.rotation.z = Math.PI / 2;
    pretzelBadge.position.y = -0.26;
    signPivot.add(pretzelBadge);
    root.add(signPivot);
    bakerySign = signPivot;
  }

  // Real warm PointLight spill onto nearby snow outside selected hero cottages
  if (hasLight) {
    const porchLight = new THREE.PointLight(0xffb55c, 1.35, 7.2, 1.9);
    porchLight.position.set(0, h * 0.48, d * 0.5 + 1.35);
    root.add(porchLight);
  }

  return { root, chimneyWorldObj: chimneyTop, bakerySign };
}

/**
 * Builds a triangular prism with guaranteed outward CCW winding and clean UVs
 * so gable walls are never backface-culled.
 */
function buildGablePrismGeo(w, peakH, d) {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const positions = [
    // Front triangle (+Z)
    -hw, 0, hd,
    hw, 0, hd,
    0, peakH, hd,
    // Back triangle (-Z)
    hw, 0, -hd,
    -hw, 0, -hd,
    0, peakH, -hd,
    // Left slope
    -hw, 0, -hd,
    -hw, 0, hd,
    0, peakH, hd,
    -hw, 0, -hd,
    0, peakH, hd,
    0, peakH, -hd,
    // Right slope
    hw, 0, hd,
    hw, 0, -hd,
    0, peakH, -hd,
    hw, 0, hd,
    0, peakH, -hd,
    0, peakH, hd,
  ];
  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    uvs.push(positions[i] * 0.25 + 0.5, positions[i + 1] * 0.25);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildBellChapel({ snowMat, trimMat, foundationMat, darkSlateMat }) {
  const root = new THREE.Group();
  root.name = 'BellChapel';

  const wallMat = makePaperMaterial(0xf1eadf, { roughness: 0.88, flatShading: true });
  const roofMat = makePaperMaterial(0x3a4959, { roughness: 0.88, flatShading: true });
  const bellMat = makePaperMaterial(0xd6a54f, { roughness: 0.55, metalness: 0.15, flatShading: true });
  const winMat = makeEmissiveWindowMaterial(0xffce78, 1.9);

  const w = 4.2;
  const d = 5.4;
  const h = 3.2;

  const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 1.2, d + 0.24), foundationMat);
  found.position.y = -0.5;
  found.receiveShadow = true;
  root.add(found);

  const nave = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  nave.position.y = h * 0.5;
  nave.castShadow = true;
  nave.receiveShadow = true;
  root.add(nave);

  // Nave pitched roof + snow
  const peakH = 1.9;
  const gableGeo = buildGablePrismGeo(w, peakH, d);
  const gable = new THREE.Mesh(gableGeo, wallMat);
  gable.position.y = h;
  gable.castShadow = true;
  gable.receiveShadow = true;
  root.add(gable);

  const halfSpan = w * 0.5 + 0.4;
  const slopeLen = Math.hypot(halfSpan, peakH + 0.1);
  const slopeAng = Math.atan2(peakH + 0.1, halfSpan);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, d + 0.6), roofMat);
    p.position.set(s * halfSpan * 0.5, h + (peakH + 0.1) * 0.5 - 0.04, 0);
    p.rotation.z = -s * slopeAng;
    p.castShadow = true;
    root.add(p);

    const ps = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.06, 0.16, d + 0.64), snowMat);
    ps.position.set(s * halfSpan * 0.5, h + (peakH + 0.1) * 0.5 + 0.1, 0);
    ps.rotation.z = -s * slopeAng;
    ps.castShadow = true;
    ps.receiveShadow = true;
    root.add(ps);
  }

  // Bell tower & spire rising at the front of the chapel
  const tw = 1.65;
  const th = 2.6;
  const towerZ = d * 0.5 - tw * 0.55;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), wallMat);
  tower.position.set(0, h + th * 0.45, towerZ);
  tower.castShadow = true;
  root.add(tower);

  // Open belfry posts
  const belfryY = h + th * 0.95;
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.62, 0.62]) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), trimMat);
      bp.position.set(sx, belfryY + 0.45, towerZ + sz);
      bp.castShadow = true;
      root.add(bp);
    }
  }

  // Paper bell hanging inside belfry
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.46, 8), bellMat);
  bell.position.set(0, belfryY + 0.42, towerZ);
  root.add(bell);

  // Folded paper spire + snow cap
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.32, 2.75, 4), roofMat);
  spire.position.set(0, belfryY + 2.28, towerZ);
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  root.add(spire);

  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.65, 4), snowMat);
  spireSnow.position.set(0, belfryY + 2.86, towerZ);
  spireSnow.rotation.y = Math.PI / 4;
  root.add(spireSnow);

  // Rose glow window + arched tall side windows
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 12), winMat);
  rose.rotation.x = Math.PI / 2;
  rose.position.set(0, h + 0.6, d * 0.5 + 0.04);
  root.add(rose);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.8, 0.14), darkSlateMat);
  door.position.set(0, 0.9, d * 0.5 + 0.04);
  root.add(door);

  for (const sz of [-1.2, 0.3]) {
    for (const sx of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.56), winMat);
      win.position.set(sx * (w * 0.5 + 0.03), h * 0.55, sz);
      root.add(win);
    }
  }

  const chapelGlow = new THREE.PointLight(0xffb860, 2.0, 10, 1.8);
  chapelGlow.position.set(0, 2.2, d * 0.5 + 1.5);
  root.add(chapelGlow);

  return { root };
}
