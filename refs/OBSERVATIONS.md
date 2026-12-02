# Reference Observations — Paper Snow Town (REALISM 4)

## 1. Sky, Sun & Morning Light
- **Single low winter sun (elevation 12°, azimuth 215°):** Warm cream-peach directional light (`#ffe2c4`, intensity `2.5–2.8`) casts long diagonal shadows across the snowy lane (`hero/01`, `wide/01`).
- **Horizon & sky gradient:** Soft peach-blush band (`#f6d5b8`) near the low sun warming the lower sky (`hero/02`), blending smoothly through cool morning mist (`#dce4f0`) into clear winter blue (`#8eb6e3`) higher overhead (`hero/01`, `away/02`).
- **Shadows are blue, never grey or black:** Unlit snow carries cool periwinkle/powder blue from the sky dome (`#7d9cc7`–`#9bb5d9` in `wide/01`, `hero/01`), driven by a sky-to-snow `HemisphereLight(0xb7cdf0, 0xc7d6eb, 0.78)` with zero `AmbientLight`.

## 2. Snow, Paper Grain & Cut Edges (REALISM 4)
- **No clipped white snow:** Sunlit snow cardstock sits at warm off-white cream (`#f2ede5`), keeping headroom below `1.0` with `toneMappingExposure = 0.78`.
- **Tactile paper-craft read:**
  - Visible matte cotton/cardstock fiber tooth (`roughness 0.86–0.94`, procedural Canvas2D grain & bump).
  - Clean faceted/folded planar faces (`flatShading: true`) so every roof fold, snowdrift bank, pine tier, and mountain ridge reads as a crisp tone step between adjacent paper planes.
  - Pale cut-paper bevels/edge highlights on layered snowdrifts, roof eaves, and distant mountain silhouettes — never dark outlines or wireframes.
- **Aerial perspective:** Far layered paper-cutout mountain ridges step back into pale blue-lavender morning fog (`#dfe6f0`, `FogExp2` density `0.0082`), matching `hero/01` and `away/02`.

## 3. Town, Pond & Storytelling Details
- **Warm windows against cool snow:** Cottage cutouts glow warm amber-honey (`#ffbe6b`–`#ffd48a`) at varied intensities (`1.3–2.0`) with selective bloom (`threshold 0.92`, `strength 0.32`) and real `PointLight` spill onto porch snow.
- **Scale contrast & near-middle-far:** Foreground snow-capped picket fences, red mailbox, and streetlamps sit 2–5m from `hero` and `ground` cameras (`motion/01`, `motion/02` bridge & fence rail proportions), middle-ground cottages and bakery sit along the curved lane, and taller pines + bell-chapel spire rise behind.
- **Frozen pond & arched footbridge:** Translucent ice-blue paper sheen (`#a7cbe0`) catching sky gradient and subtle concentric ice lines (`away/02`), crossed by a snow-topped arched paper footbridge (`motion/02`).
- **Color discipline:** 3 distinct winter pine greens (deep spruce `#2e4c44`, slate pine `#3e5f68`, winter sage `#4e6959`) instead of one uniform green; muted cozy cardstock walls (cream, dusty terracotta, slate blue, ochre, sage) under thick folded white snow blankets.
