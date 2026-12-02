import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makePaperMaterial } from './paperMaterials.js';

export function makeRenderer(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  return renderer;
}

/**
 * Direction #11: Snowy village morning (paper-craft edition).
 * One low sun at elevation 12°, azimuth 215° drives the sky dome, directional shadows,
 * cool blue hemisphere fill, cut-paper sun & clouds, and morning fog.
 */
export function makeSkyAndLight(scene, renderer) {
  const elevation = 12.5;
  const azimuth = 156;

  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - elevation),
    THREE.MathUtils.degToRad(azimuth)
  );

  // Paper-craft morning sky dome with subtle paper tooth dither and peach-blue gradient
  const skyGeo = new THREE.SphereGeometry(260, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uZenith: { value: new THREE.Color(0x6fa2df) },
      uMidSky: { value: new THREE.Color(0xbcd5f2) },
      uHorizon: { value: new THREE.Color(0xf2e3df) },
      uSunGlow: { value: new THREE.Color(0xffd7b0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunGlow;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.82, h));

        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        float horizonBand = 1.0 - smoothstep(0.0, 0.42, h);
        col = mix(col, uSunGlow, pow(sunAmt, 2.8) * 0.65 * horizonBand + pow(sunAmt, 12.0) * 0.35);

        // Very subtle cardstock sky grain
        float grain = (hash(gl_FragCoord.xy * 0.5) - 0.5) * 0.014;
        col += grain;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Layered cut-paper sun disc positioned along sunDir
  const sunGroup = new THREE.Group();
  const sunPos = sunDir.clone().multiplyScalar(175);
  sunGroup.position.copy(sunPos);
  sunGroup.lookAt(0, 0, 0);

  const outerHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfee1b8,
    transparent: true,
    opacity: 0.48,
    fog: false,
    depthWrite: false,
  });
  const outerHalo = new THREE.Mesh(new THREE.CircleGeometry(14.5, 32), outerHaloMat);
  sunGroup.add(outerHalo);

  const sunCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c4,
    fog: false,
  });
  const sunCore = new THREE.Mesh(new THREE.CircleGeometry(8.8, 32), sunCoreMat);
  sunCore.position.z = 0.4;
  sunGroup.add(sunCore);
  scene.add(sunGroup);

  // Layered folded-paper clouds drifting high in the winter morning sky
  const cloudGroup = new THREE.Group();
  const cloudBaseMat = makePaperMaterial(0xf3eee9, {
    roughness: 0.92,
    flatShading: true,
    emissive: 0xffe4cc,
    emissiveIntensity: 0.24,
  });
  const cloudShadowMat = makePaperMaterial(0xdbe3f0, {
    roughness: 0.94,
    flatShading: true,
    emissive: 0xb8c8df,
    emissiveIntensity: 0.16,
  });

  const cloudSpecs = [
    { x: -42, y: 31, z: -72, s: 1.3 },
    { x: -12, y: 36, z: -85, s: 1.5 },
    { x: 26, y: 29, z: -76, s: 1.2 },
    { x: 54, y: 34, z: -56, s: 1.4 },
    { x: -58, y: 28, z: -26, s: 1.1 },
    { x: 48, y: 33, z: 18, s: 1.3 },
    { x: -24, y: 35, z: 54, s: 1.4 },
    { x: 18, y: 30, z: 62, s: 1.15 },
  ];

  const cloudMeshes = [];
  for (let i = 0; i < cloudSpecs.length; i++) {
    const cs = cloudSpecs[i];
    const c = new THREE.Group();
    const puffs = [
      { ox: 0, oy: 0.3, oz: 0, rx: 4.8, ry: 2.0 },
      { ox: -3.2, oy: -0.2, oz: 0.35, rx: 3.2, ry: 1.45 },
      { ox: 3.4, oy: -0.15, oz: -0.3, rx: 3.4, ry: 1.55 },
      { ox: 1.1, oy: 1.1, oz: 0.45, rx: 2.8, ry: 1.3 },
    ];
    for (let p = 0; p < puffs.length; p++) {
      const pf = puffs[p];
      const geo = new THREE.CylinderGeometry(pf.rx * 0.85, pf.rx, 0.45, 10, 1);
      geo.rotateX(Math.PI / 2);
      geo.scale(1, pf.ry / pf.rx, 1);
      const mesh = new THREE.Mesh(geo, p % 2 === 0 ? cloudBaseMat : cloudShadowMat);
      mesh.position.set(pf.ox, pf.oy, pf.oz);
      c.add(mesh);
    }
    c.position.set(cs.x, cs.y, cs.z);
    c.scale.setScalar(cs.s);
    c.lookAt(0, cs.y - 8, 0);
    c.userData = { baseX: cs.x, speed: 0.14 + (i % 3) * 0.05, phase: i * 1.3 };
    cloudGroup.add(c);
    cloudMeshes.push(c);
  }
  scene.add(cloudGroup);

  // Single Directional Sun Light
  const sun = new THREE.DirectionalLight(0xffe4c2, 3.65);
  sun.position.copy(sunDir).multiplyScalar(78);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -42;
  sc.right = sc.top = 42;
  sc.near = 10;
  sc.far = 180;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.032;
  scene.add(sun);
  scene.add(sun.target);

  // Sky-tinted HemisphereLight so snow shadows are luminous periwinkle-blue, never grey or black
  const hemi = new THREE.HemisphereLight(0x94bff5, 0xc2d2e8, 0.74);
  scene.add(hemi);

  // Subtle PMREM environment from sky dome for realistic soft sky reflections on pond ice
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(skyDome.clone());
  scene.environment = pmrem.fromScene(envScene).texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  // Morning fog matching horizon mist
  scene.fog = new THREE.FogExp2(0xe2e8f2, 0.0076);

  return { sun, sunDir, cloudMeshes };
}

export function makePostProcessing(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  composer.setSize(window.innerWidth, window.innerHeight);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Bloom strictly on real light sources (warm windows, lanterns, sun core)
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.3,
    0.42,
    0.92
  );
  composer.addPass(bloomPass);

  const smaaPass = new SMAAPass(
    window.innerWidth * Math.min(window.devicePixelRatio || 1, 2),
    window.innerHeight * Math.min(window.devicePixelRatio || 1, 2)
  );
  composer.addPass(smaaPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return { composer, bloomPass, smaaPass };
}
