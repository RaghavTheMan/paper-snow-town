<div align="center">

# ❄️ Paper Snow Town

**A cozy handmade paper-craft village in Three.js, the morning after the first snow — with a steam train that takes you on an infinite winter ride.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-486488?style=for-the-badge&logo=github)](https://raghavtheman.github.io/paper-snow-town/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL2-black?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Zero Assets](https://img.shields.io/badge/Downloaded%20Assets-Zero-3b6355?style=for-the-badge)](#everything-made-in-code)

**[✨ Visit Live Site](https://raghavtheman.github.io/paper-snow-town/)** · **[🎬 Clean Capture Mode (`?cam=hero&hud=0`)](https://raghavtheman.github.io/paper-snow-town/?cam=hero&hud=0)**

<br />

<img src="docs/screenshots/hero.png" alt="Paper Snow Town hero view down the snowy lane at morning light" width="100%" />

</div>

---

## 🚂 Paper Steam Train & Infinite Ride

Climb aboard at **Paper Snow Station** on the eastern edge of town:

- **🚂 Journey Out (Infinite):** The steam train whistles, pulls out of Paper Snow Station, enters the stone-paper mountain tunnel, and embarks on an **endless winter ride** through recycling snow valleys, pine forests, frozen river trestles, lonely cabins, and parallax mountain ridges — continuing forever until you click **Cancel & Return to Town** (or press `Esc`).
- **🏘️ Journey to Town:** Start out in the snowy wilderness and ride back into Paper Snow Town, gliding smoothly into the station.
- **🎥 Switch Ride Views (`V`):** Cycle between **Side Chase**, **Window Seat**, and **Low Trackside** cameras during any ride.

| Infinite Winter Ride — Side Chase | Infinite Winter Ride — Trackside |
| :---: | :---: |
| <img src="docs/screenshots/train-side.png" alt="Paper steam train riding infinitely through snowy paper pines" width="100%" /> | <img src="docs/screenshots/train-trackside.png" alt="Low trackside angle of the folded-paper steam locomotive" width="100%" /> |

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
| **`1` – `5`** | Switch town camera presets (`Hero`, `Wide`, `Ground`, `Away`, `Motion`) |
| **Mouse Drag / Scroll** | Orbit and zoom freely around the village |
| **`C`** | Toggle smooth cinematic town camera tour |
| **`M`** | Toggle synthesized Web Audio winter morning ambience & train chug/whistle |
| **`V`** | Cycle train camera (`Side`, `Window`, `Trackside`) during a ride |
| **`Esc`** | Cancel ride & return smoothly to Paper Snow Station |
| **`?hud=0`** | Hide the UI pill bar for clean full-screen framing |
| **`?cam=<name>`** | Start directly on `hero`, `wide`, `ground`, `away`, or `motion` |

---

## ✂️ Everything Made in Code

Zero external 3D models, zero image textures, and zero audio files — every surface, fold, flake, train car, and sound is generated procedurally:

- **Cotton Cardstock & Folded Paper (`src/paperMaterials.js`):** Procedural Canvas2D pulp grain, fine fiber tooth bump maps, and faceted planes so every roof, snowdrift, and ridge breaks into crisp folded-paper tone steps.
- **Paper Steam Train & Infinite Treadmill (`src/train.js`, `src/infiniteWorld.js`):** Folded locomotive, brass boiler bands, spinning wheels & side rods, coal tender, glowing passenger coaches, curled paper steam plume, Paper Snow Station, and a zero-drift 7-chunk procedural winter countryside.
- **Morning Light & Blue Shadows (`src/skyAndLight.js`):** One low morning sun (`12.5°` elevation) with a cut-paper sky dome, layered paper clouds, sky-tinted `HemisphereLight` for powder-blue shadows, SMAA, and selective bloom on warm windows, lanterns, and headlamp.
- **Town, Pond & Storytelling Props (`src/terrain.js`, `src/water.js`, `src/town.js`, `src/props.js`, `src/trees.js`):** Folded cottages, Village Bakery with striped awning, hillside Bell-Chapel, frozen pond with arched footbridge, three-tone paper pines, snow-capped picket fences, red mailbox, sled, firewood piles, and a front-yard snowman.
- **Living Paper Motion (`src/life.js`, `src/audio.js`):** Curled-paper chimney smoke, tumbling snowflakes, circling origami birds, a villager with a wagging paper dog, an ice skater on the pond, plus Web Audio winter breeze, bell chimes, train chug, and steam whistle.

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
