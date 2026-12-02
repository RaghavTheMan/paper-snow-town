import * as THREE from 'three';
import { heightAt, laneXAt } from './terrain.js';
import { makePaperMaterial, makeEmissiveWindowMaterial } from './paperMaterials.js';

/**
 * Foreground and street-level storytelling paper props:
 * snow-capped picket fences, glowing streetlamps, red mailbox, sled, firewood stack,
 * village signpost, pondside bench, and paper stepping stones.
 */
export function makeProps(scene) {
  const group = new THREE.Group();
  group.name = 'PaperProps';

  const whiteFenceMat = makePaperMaterial(0xf1ebe1, { roughness: 0.88, flatShading: true });
  const snowMat = makePaperMaterial(0xf6f2eb, { roughness: 0.9, flatShading: true });
  const darkIronMat = makePaperMaterial(0x2f3742, { roughness: 0.82, flatShading: true });
  const woodMat = makePaperMaterial(0x7c5942, { roughness: 0.9, flatShading: true });
  const darkWoodMat = makePaperMaterial(0x5a3e2e, { roughness: 0.92, flatShading: true });
  const redMat = makePaperMaterial(0xb4433a, { roughness: 0.86, flatShading: true });
  const stoneMat = makePaperMaterial(0xc0cad6, { roughness: 0.92, flatShading: true });
  const lanternGlowMat = makeEmissiveWindowMaterial(0xffcf7a, 2.2);

  // 1. Snow-capped paper picket fences flanking the foreground & mid lane
  const addFenceRun = (x0, z0, x1, z1, pickets = 11) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    // Two horizontal rails built piece-by-piece per segment so they follow terrain slope
    for (let i = 0; i < pickets; i++) {
      const t = i / (pickets - 1);
      const px = THREE.MathUtils.lerp(x0, x1, t);
      const pz = THREE.MathUtils.lerp(z0, z1, t);
      const py = heightAt(px, pz);

      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.84, 0.055), whiteFenceMat);
      picket.position.set(px, py + 0.36, pz);
      picket.rotation.y = angle + Math.PI / 2;
      picket.castShadow = true;
      picket.receiveShadow = true;
      group.add(picket);

      // Pointed picket cap + tiny snow puff
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.14, 4), whiteFenceMat);
      tip.position.set(px, py + 0.84, pz);
      tip.rotation.y = angle + Math.PI / 4;
      group.add(tip);

      const snowPuff = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.07), snowMat);
      snowPuff.position.set(px, py + 0.89, pz);
      snowPuff.rotation.y = angle + Math.PI / 2;
      group.add(snowPuff);
    }

    // Continuous top & bottom rails between endpoints
    const segs = 4;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const ax = THREE.MathUtils.lerp(x0, x1, t0);
      const az = THREE.MathUtils.lerp(z0, z1, t0);
      const ay = heightAt(ax, az);
      const bx = THREE.MathUtils.lerp(x0, x1, t1);
      const bz = THREE.MathUtils.lerp(z0, z1, t1);
      const by = heightAt(bx, bz);

      const segLen = Math.hypot(bx - ax, bz - az);
      const pitch = Math.atan2(by - ay, segLen);
      const yaw = Math.atan2(bx - ax, bz - az);

      for (const ry of [0.24, 0.56]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, segLen + 0.04), whiteFenceMat);
        rail.position.set((ax + bx) * 0.5, (ay + by) * 0.5 + ry, (az + bz) * 0.5);
        rail.rotation.order = 'YXZ';
        rail.rotation.y = yaw;
        rail.rotation.x = -pitch;
        rail.castShadow = true;
        group.add(rail);
      }
    }
    void len;
  };

  // Left foreground picket fence along lane in front of ForegroundCottage
  addFenceRun(laneXAt(15.2) - 2.35, 15.2, laneXAt(11.4) - 2.35, 11.4, 9);
  addFenceRun(laneXAt(8.0) - 2.45, 8.0, laneXAt(3.6) - 2.45, 3.6, 10);
  // Right foreground picket fence
  addFenceRun(laneXAt(15.0) + 2.35, 15.0, laneXAt(10.5) + 2.35, 10.5, 10);

  // 2. Red folded-paper mailbox near the left foreground fence
  const mbX = laneXAt(13.6) - 2.05;
  const mbZ = 13.6;
  const mbY = heightAt(mbX, mbZ);
  const mailbox = new THREE.Group();
  mailbox.position.set(mbX, mbY, mbZ);
  mailbox.rotation.y = 0.28;

  const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.96, 0.11), darkWoodMat);
  mbPost.position.y = 0.44;
  mbPost.castShadow = true;
  mailbox.add(mbPost);

  const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.46), redMat);
  mbBox.position.y = 0.98;
  mbBox.castShadow = true;
  mailbox.add(mbBox);

  const mbRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 6, 1, false, 0, Math.PI), redMat);
  mbRoof.rotation.z = Math.PI / 2;
  mbRoof.rotation.y = Math.PI / 2;
  mbRoof.position.y = 1.09;
  mailbox.add(mbRoof);

  const mbSnow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.48), snowMat);
  mbSnow.position.y = 1.21;
  mailbox.add(mbSnow);

  const mbFlag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.08), whiteFenceMat);
  mbFlag.position.set(0.16, 1.04, 0.1);
  mailbox.add(mbFlag);
  group.add(mailbox);

  // 3. Glowing paper streetlamps along the lane & pond bridge
  const lampCoords = [
    { x: laneXAt(13.2) + 2.05, z: 13.2, withLight: true },
    { x: laneXAt(6.0) - 2.15, z: 6.0, withLight: true },
    { x: laneXAt(-1.8) + 2.15, z: -1.8, withLight: true },
    { x: laneXAt(-10.0) - 2.1, z: -10.0, withLight: false },
    { x: 4.9, z: 6.1, withLight: true }, // near pond footbridge
    { x: -3.2, z: -14.2, withLight: false }, // near chapel steps
  ];

  for (const lc of lampCoords) {
    const ly = heightAt(lc.x, lc.z);
    const lamp = new THREE.Group();
    lamp.position.set(lc.x, ly, lc.z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.3, 6), darkIronMat);
    plinth.position.y = 0.12;
    plinth.castShadow = true;
    lamp.add(plinth);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.35, 6), darkIronMat);
    pole.position.y = 1.32;
    pole.castShadow = true;
    lamp.add(pole);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.36, 4), lanternGlowMat);
    head.position.y = 2.62;
    head.rotation.y = Math.PI / 4;
    lamp.add(head);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 4), darkIronMat);
    cap.position.y = 2.88;
    cap.rotation.y = Math.PI / 4;
    cap.castShadow = true;
    lamp.add(cap);

    const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 4), snowMat);
    capSnow.position.y = 2.95;
    capSnow.rotation.y = Math.PI / 4;
    lamp.add(capSnow);

    if (lc.withLight) {
      const lpt = new THREE.PointLight(0xffb85f, 1.85, 8.0, 1.8);
      lpt.position.y = 2.55;
      lamp.add(lpt);
    }

    group.add(lamp);
  }

  // 4. Leaning wooden/cardboard sled beside ForegroundCottage porch steps (detail for `ground` shot)
  const sledX = -3.35;
  const sledZ = 11.45;
  const sledY = heightAt(sledX, sledZ);
  const sled = new THREE.Group();
  sled.position.set(sledX, sledY + 0.14, sledZ);
  sled.rotation.set(0.08, 0.78, 0.04);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 1.05), redMat);
  deck.castShadow = true;
  sled.add(deck);
  for (const sx of [-0.22, 0.22]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 1.16), darkIronMat);
    runner.position.set(sx, -0.09, 0.04);
    sled.add(runner);
  }
  group.add(sled);

  // Small folded-paper snowman in ForegroundCottage front yard
  const smX = -2.85;
  const smZ = 7.45;
  const smY = heightAt(smX, smZ);
  const snowman = new THREE.Group();
  snowman.position.set(smX, smY, smZ);
  snowman.rotation.y = 0.55;
  const smBody1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), snowMat);
  smBody1.position.y = 0.3;
  smBody1.castShadow = true;
  snowman.add(smBody1);
  const smBody2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), snowMat);
  smBody2.position.y = 0.78;
  smBody2.castShadow = true;
  snowman.add(smBody2);
  const smHead = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), snowMat);
  smHead.position.y = 1.14;
  smHead.castShadow = true;
  snowman.add(smHead);
  const smScarf = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.09, 7), redMat);
  smScarf.position.y = 0.98;
  snowman.add(smScarf);
  const smHat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.24, 7), darkIronMat);
  smHat.position.y = 1.38;
  snowman.add(smHat);
  const smBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 7), darkIronMat);
  smBrim.position.y = 1.28;
  snowman.add(smBrim);
  const smNose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 5), makePaperMaterial(0xe07834, { roughness: 0.85, flatShading: true }));
  smNose.rotation.x = Math.PI / 2;
  smNose.position.set(0, 1.14, 0.22);
  snowman.add(smNose);
  group.add(snowman);

  // 5. Stacked paper firewood logs under cottage eaves
  const addWoodPile = (wx, wz, rotY) => {
    const wy = heightAt(wx, wz);
    const pile = new THREE.Group();
    pile.position.set(wx, wy, wz);
    pile.rotation.y = rotY;
    for (let row = 0; row < 3; row++) {
      const count = 4 - row;
      for (let i = 0; i < count; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 6), woodMat);
        log.rotation.x = Math.PI / 2;
        log.position.set((i - (count - 1) * 0.5) * 0.17, 0.08 + row * 0.135, 0);
        log.castShadow = true;
        pile.add(log);
      }
    }
    const topSnow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.54), snowMat);
    topSnow.position.set(0, 0.45, 0);
    pile.add(topSnow);
    group.add(pile);
  };
  addWoodPile(-4.2, 6.9, 1.25);
  addWoodPile(-4.7, -1.3, 1.38);

  // 6. Village wooden signpost near lane fork to pond bridge
  const spX = laneXAt(4.2) + 2.05;
  const spZ = 4.2;
  const spY = heightAt(spX, spZ);
  const signpost = new THREE.Group();
  signpost.position.set(spX, spY, spZ);

  const spPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.85, 6), darkWoodMat);
  spPost.position.y = 0.88;
  spPost.castShadow = true;
  signpost.add(spPost);

  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.19, 0.06), whiteFenceMat);
  arm1.position.set(0.32, 1.62, 0);
  arm1.rotation.y = -0.25;
  arm1.castShadow = true;
  signpost.add(arm1);

  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.06), whiteFenceMat);
  arm2.position.set(-0.26, 1.36, 0.04);
  arm2.rotation.y = 0.35;
  arm2.castShadow = true;
  signpost.add(arm2);

  const spSnow = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 6), snowMat);
  spSnow.position.y = 1.86;
  signpost.add(spSnow);
  group.add(signpost);

  // 7. Snow-dusted wooden bench overlooking the frozen pond
  const bx = 8.4;
  const bz = 1.1;
  const by = heightAt(bx, bz);
  const bench = new THREE.Group();
  bench.position.set(bx, by, bz);
  bench.rotation.y = -0.68;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.45), woodMat);
  seat.position.y = 0.42;
  seat.castShadow = true;
  bench.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 0.07), woodMat);
  back.position.set(0, 0.72, -0.2);
  back.rotation.x = -0.14;
  back.castShadow = true;
  bench.add(back);

  for (const lx of [-0.54, 0.54]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.4), darkIronMat);
    leg.position.set(lx, 0.2, 0);
    leg.castShadow = true;
    bench.add(leg);
  }

  const benchSnow = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.38), snowMat);
  benchSnow.position.set(0, 0.48, 0.02);
  bench.add(benchSnow);
  group.add(bench);

  // 8. Paper stepping stones leading from lane to ForegroundCottage & Bakery
  const addSteppingStones = (sx0, sz0, sx1, sz1, count) => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = THREE.MathUtils.lerp(sx0, sx1, t) + ((i % 2) - 0.5) * 0.22;
      const z = THREE.MathUtils.lerp(sz0, sz1, t);
      const y = heightAt(x, z);
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.05, 7), stoneMat);
      stone.position.set(x, y - 0.005, z);
      stone.rotation.y = i * 0.9;
      stone.receiveShadow = true;
      group.add(stone);
    }
  };
  addSteppingStones(laneXAt(9.8) - 1.4, 9.8, -3.5, 9.5, 4);
  addSteppingStones(laneXAt(1.8) + 1.4, 1.8, 3.1, 1.6, 3);

  scene.add(group);
  return group;
}
