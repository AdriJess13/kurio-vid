# kurio-vid: Office Walk × 10 styles

A 5-second vertical animation (1080×1920, 60 fps, 300 frames) made with [Remotion](https://www.remotion.dev/).
An office worker (shirt, tie, trousers, shoes) walks left to right through an office carrying a stack of
papers on his forearm. The camera tracks him while desks, monitors, windows, a plant, a whiteboard with a chart,
a wall clock and a water cooler scroll past. At **2.7 s** the top sheet slips off and floats away behind him.

The same scene is rendered in a neutral base version and ten styles:

| Composition | Style | Tech |
|---|---|---|
| `00-Base` | Neutral reference | SVG |
| `01-PixelArt` | 16-bit game: HUD (TASKS 3/10, steps, XP, 3 hearts), "OFFICE QUEST" sign, sunset window, crowd with GO! → OOPS, -1 heart | 180×320 canvas ×6, sprite-stepped at 12 fps |
| `02-ChalkBoard` | Chalk lesson: notes written on, ✓ crossed out, "1 SHEET LOST!", "papers: 5 -> 4", dashed sheet path | SVG + feTurbulence/feDisplacementMap chalk filter |
| `03-GlowSketch` | Dotted golden glowing lines, spotlight, floor ring, "OFFICE" label | SVG dashed strokes + blur glow |
| `04-PS2` | Early-2000s console look: low-poly, tiny nearest-filtered textures, flat light, fog, sunset | Three.js at 1/3 res, upscaled, scanlines |
| `05-ComicArt` | Pop-art: two panels, halftone, speed lines, caption, WHOOPS! burst, face panel switches to shocked | SVG |
| `06-FlatVector` | Flat corporate: dusk blue, skyline + moon window, lamps with light cones, sheet speed lines | SVG |
| `07-MinimalLine` | White hairlines on black, dot joints with rotating rings, construction circles, rippling pins | SVG |
| `08-CGIMotion` | Night office: reflective floor, fog layers, cyan rim lights, floor rings, glowing monitors, dust, ACES + bloom | Three.js + Reflector + UnrealBloom |
| `09-LegoStyle` | Glossy toy bricks with studs, minifigure (rigid legs swing from the hip), tiled floor, soft shadows, blurred background | Three.js, MeshPhysicalMaterial clearcoat + RoomEnvironment |
| `10-Explainer3D` | Pastel peach & mint clay world, close low 3/4 camera, blurred background layer, sharp worker with contact shadow | Three.js, two layered canvases |

## Rendered videos

Ready-made renders are in [`renders/`](renders) (H.264, CRF 18), with a contact sheet of every style at 3.1 s.

## Run

```bash
npm install
npm run dev            # Remotion Studio: preview every composition
npm run render:all     # renders out/<id>.mp4 for all compositions
npm run render:all -- 05-ComicArt 09-LegoStyle   # just some
```

On a machine without a GPU (CI, cloud containers) render WebGL with SwiftShader:
`GL=swangle npm run render:all`. `CHROME=/path/to/chrome` picks a specific browser binary.

## How it fits together

- `src/shared/walk.ts`: **the one walk cycle** shared by every style. Pelvis position is a pure function of time.
  Each foot has a world-space plant position that is held exactly during stance, and the knee comes from
  2-bone IK between hip and ankle, so planted feet never slide (verified: 0.0 m slip over all 300 frames).
  Far arm swings in counter-phase; the near arm holds the paper stack on a near-horizontal forearm.
- `src/shared/scene.ts`: the slipping sheet's trajectory (starts exactly on top of the stack at 2.7 s,
  drag + draft + flutter), the camera track and the office layout (`PROPS`) that all styles draw from.
- `src/shared/random.ts`: seeded PRNG/hash. Nothing uses `Math.random`, so every render is identical.
- `src/shared/Worker2D.tsx`, `workerLines.ts`, `propPaths.ts`: 2D renderers of the shared pose / layout.
- `src/shared/Worker3D.tsx`, `Office3D.tsx`, `Layered.tsx`: 3D rig, block-built office (each 3D style swaps
  the block: plain box, toy brick with studs, rounded clay) and the blurred-background layering.
- `src/styles/*`: one file per style.

Fonts (Press Start 2P, Gochi Hand, Bangers; SIL OFL, via @fontsource) live in `public/fonts`, so rendering
needs no network.
