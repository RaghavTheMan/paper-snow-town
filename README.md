<div align="center">

# ❄️ Paper Snow Town

**A cozy handmade paper-craft village in Three.js, the morning after the first snow.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-486488?style=for-the-badge&logo=github)](https://raghavtheman.github.io/paper-snow-town/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL2-black?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Zero Assets](https://img.shields.io/badge/Downloaded%20Assets-Zero-3b6355?style=for-the-badge)](#everything-made-in-code)

**[✨ Visit Live Site](https://raghavtheman.github.io/paper-snow-town/)** · **[🎬 Clean Capture Mode (`?cam=hero&hud=0`)](https://raghavtheman.github.io/paper-snow-town/?cam=hero&hud=0)**

<br />

<img src="docs/screenshots/hero.png" alt="Paper Snow Town hero view down the snowy lane at morning light" width="100%" />

</div>

---

## 📸 Around the Village

| Wide Overlook | Porch Close-Up |
| :---: | :---: |
| <img src="docs/screenshots/wide.png" alt="Wide hillside view of Paper Snow Town" width="100%" /> | <img src="docs/screenshots/ground.png" alt="Eye-level view of cottage porch, sled, and glowing windows" width="100%" /> |
| **Sunny Lane (Looking Away)** | **Frozen Pond & Bakery** |
| <img src="docs/screenshots/away.png" alt="Looking down the sunny lane with blue snow shadows" width="100%" /> | <img src="docs/screenshots/motion.png" alt="Bakery, footbridge, villager and dog, and pond skater" width="100%" /> |

---

## 🎮 Controls & URL Options

| Key / Input | Action |
| :--- | :--- |
| **`1` – `5`** | Switch camera presets (`Hero`, `Wide`, `Ground`, `Away`, `Motion`) |
| **Mouse Drag / Scroll** | Orbit and zoom freely around the village |
| **`C`** | Toggle smooth cinematic camera tour |
| **`M`** | Toggle synthesized Web Audio winter morning ambience |
| **`?hud=0`** | Hide the UI pill bar for clean full-screen framing |
| **`?cam=<name>`** | Start directly on `hero`, `wide`, `ground`, `away`, or `motion` |

---

## ✂️ Everything Made in Code

Zero external 3D models, zero image textures, and zero audio files — every surface, fold, flake, and sound is generated procedurally:

- **Cotton Cardstock & Folded Paper (`src/paperMaterials.js`):** Procedural Canvas2D pulp grain, fine fiber tooth bump maps, and faceted planes so every roof, snowdrift, and ridge breaks into crisp folded-paper tone steps.
- **Morning Light & Blue Shadows (`src/skyAndLight.js`):** One low morning sun (`12.5°` elevation) with a cut-paper sky dome, layered paper clouds, sky-tinted `HemisphereLight` for powder-blue shadows, SMAA, and selective bloom on warm windows and streetlamps.
- **Town, Pond & Storytelling Props (`src/terrain.js`, `src/water.js`, `src/town.js`, `src/props.js`, `src/trees.js`):** Folded cottages, Village Bakery with striped awning, hillside Bell-Chapel, frozen pond with arched footbridge, three-tone paper pines, snow-capped picket fences, red mailbox, sled, firewood piles, and a front-yard snowman.
- **Living Paper Motion (`src/life.js`):** Spiraling curled-paper chimney smoke, tumbling hexagonal snowflakes, swaying conifers, circling origami birds, a bundled-up villager with a wagging paper dog, and an ice skater gliding across the pond.
- **Winter Morning Audio (`src/audio.js`):** Pure Web Audio API bandpass-filtered winter breeze and occasional soft chapel bell harmonics.

---

## 🛠️ Run Locally

```bash
git clone https://github.com/RaghavTheMan/paper-snow-town.git
cd paper-snow-town
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. To create a production build:

```bash
npm run build
```

---

## 📚 Design Notes & Credits

Built with the [`world-taste`](https://github.com/StarKnightt/world-taste) workflow (reference study → observations → system-by-system build → real-browser visual checks):

- Reference observations: [refs/OBSERVATIONS.md](refs/OBSERVATIONS.md)
- Wikimedia Commons reference photo credits (used strictly for light, color, and composition studies — never shipped in the build): [refs/CREDITS.md](refs/CREDITS.md)
