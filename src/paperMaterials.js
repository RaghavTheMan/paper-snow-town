import * as THREE from 'three';

let sharedPaperTextures = null;

/**
 * Generates seamless tileable Canvas2D textures representing matte handmade cotton/cardstock paper:
 * subtle fiber speckles, fine tooth bump map, and matte roughness variation.
 */
export function getPaperTextures() {
  if (sharedPaperTextures) return sharedPaperTextures;

  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  // Base neutral fills
  aCtx.fillStyle = '#f8f7f5';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  // Deterministic PRNG for repeatable paper tooth
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Fine mottled pulp grain
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    const shade = 232 + Math.floor(rand() * 23);
    aCtx.fillStyle = `rgba(${shade},${shade - 1},${shade - 3},0.32)`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const bVal = 110 + Math.floor(rand() * 38);
    bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.45)`;
    bCtx.fillRect(x, y, r * 1.2, r * 1.2);
  }

  // Subtle short cotton paper fibers (wrapped seamlessly)
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 8;
    const ang = rand() * Math.PI * 2;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    const light = rand() > 0.45;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -16 || x + ox > size + 16 || y + oy < -16 || y + oy > size + 16) continue;
        aCtx.strokeStyle = light ? 'rgba(255,253,248,0.22)' : 'rgba(195,188,178,0.16)';
        aCtx.lineWidth = 0.7;
        aCtx.beginPath();
        aCtx.moveTo(x + ox, y + oy);
        aCtx.lineTo(x + ox + dx, y + oy + dy);
        aCtx.stroke();

        bCtx.strokeStyle = light ? 'rgba(165,165,165,0.28)' : 'rgba(95,95,95,0.25)';
        bCtx.lineWidth = 0.8;
        bCtx.beginPath();
        bCtx.moveTo(x + ox, y + oy);
        bCtx.lineTo(x + ox + dx, y + oy + dy);
        bCtx.stroke();

        const rv = light ? 215 : 242;
        rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.25)`;
        rCtx.lineWidth = 1.0;
        rCtx.beginPath();
        rCtx.moveTo(x + ox, y + oy);
        rCtx.lineTo(x + ox + dx, y + oy + dy);
        rCtx.stroke();
      }
    }
  }

  const configure = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  sharedPaperTextures = {
    map: configure(albedoCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false),
  };
  return sharedPaperTextures;
}

/**
 * Creates a matte folded-cardstock material with crisp planar tone steps (`flatShading: true`),
 * paper grain bump, and optional repeat scaling.
 */
export function makePaperMaterial(colorHex, opts = {}) {
  const tex = getPaperTextures();
  const {
    roughness = 0.89,
    metalness = 0.0,
    bumpScale = 0.018,
    flatShading = true,
    side = THREE.FrontSide,
    vertexColors = false,
    repeat = 1,
    emissive = 0x000000,
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
  } = opts;

  let map = tex.map;
  let bumpMap = tex.bumpMap;
  let roughnessMap = tex.roughnessMap;

  if (repeat !== 1) {
    map = tex.map.clone();
    map.repeat.set(repeat, repeat);
    map.needsUpdate = true;
    bumpMap = tex.bumpMap.clone();
    bumpMap.repeat.set(repeat, repeat);
    bumpMap.needsUpdate = true;
    roughnessMap = tex.roughnessMap.clone();
    roughnessMap.repeat.set(repeat, repeat);
    roughnessMap.needsUpdate = true;
  }

  return new THREE.MeshStandardMaterial({
    color: colorHex,
    map,
    bumpMap,
    bumpScale,
    roughnessMap,
    roughness,
    metalness,
    flatShading,
    side,
    vertexColors,
    emissive,
    emissiveIntensity,
    transparent,
    opacity,
  });
}

/**
 * Warm glowing paper-cutout window material that crosses the bloom threshold cleanly.
 */
export function makeEmissiveWindowMaterial(colorHex = 0xffca7a, intensity = 1.65) {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: intensity,
    roughness: 0.7,
    metalness: 0.0,
  });
}
