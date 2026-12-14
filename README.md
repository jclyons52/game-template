# Crystal Temple — browser 3D game template

![Gameplay](docs/screenshot.png)

A playable third-person collectathon that doubles as the starting point for new
browser 3D games. You get the boring-but-essential parts of a game project on
day one — game states, save data, input abstraction, audio, a tuned character
controller, an asset pipeline, tests — and a working level to prove it all runs.

**▶ [Play the demo](https://jclyons52.github.io/game-template/)** &nbsp;·&nbsp;
no install, runs in the browser.

Built with **React Three Fiber** (3D), **Rapier** (physics), **postprocessing**
(bloom), **three-mesh-bvh** (fast raycasts) and **glTF Transform** (asset
pipeline).

```bash
npm install
npm run dev        # http://localhost:5173
```

## Start a new game from this template

```bash
npm run new-game -- ../my-game --install --git
```

That copies the project, renames the package, page title and README, drops the
`new-game` script and (optionally) installs dependencies and makes the first
commit. Then edit two files and you have your own game:

| Want to change | Edit |
| --- | --- |
| How it feels (speeds, gravity, jump, camera) | `src/game.config.ts` |
| The level (platforms, crystals, spawn) | `src/game/level.ts` |

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `WASD` / arrows | left stick |
| Jump | `Space` | JUMP |
| Glide | hold `Space` while falling | hold JUMP |
| Sprint | `Shift` | RUN |
| Look | drag / arrow-free mouse drag, wheel to zoom | drag anywhere |
| Pause | `Esc` / `P` | pause button |
| Restart | `R` | — |

## What's in the box

- **Character controller** that feels right: gravity-driven capsule, coyote
  time, jump buffering, variable jump height, hold-to-glide, camera-relative
  steering, void respawn. All frame-rate independent.
- **Third-person camera** with damped follow, drag-to-look, zoom and wall
  occlusion (a wall can never swallow the view).
- **Explicit phase machine** (`menu → playing → paused → over/won`) with
  transitions that are impossible to get wrong.
- **State split that scales**: React renders menus and HUD; per-frame simulation
  values live in plain mutable objects so the scene never re-renders at 60 fps.
- **Save system** with versioning, tolerant parsing and a memory fallback for
  blocked storage.
- **Input abstraction** — actions (`jump`, `glide`, `sprint`) rather than key
  codes, with keyboard and touch feeding the same controller.
- **Synthesised audio** (no asset files), **bloom/vignette**, **adaptive DPR**
  and a one-way quality downgrade when the frame rate sags.
- **glTF pipeline**: `assets-source/*.glb` → dedup/prune/weld/flatten/join →
  meshopt → `public/models/*.glb`, with a manifest and `useModel()` loader.
- **45 unit tests** over the parts you can test without a GPU: state machine,
  save parsing, input mapping, scoring, and level-design invariants (crystal
  reachability, headroom at spawn, gap-jump reach).

## Project layout

```
src/
  game.config.ts        every tunable number in one table
  game/
    types.ts            phases, settings, save + result shapes
    stateMachine.ts     legal phase transitions (pure, tested)
    store.ts            zustand store: run state, settings, persistence
    save.ts             versioned localStorage with defensive parsing
    input.ts            keyboard + touch -> semantic actions
    audio.ts            WebAudio blips, no files
    scoring.ts          score/time maths (pure, tested)
    math.ts             approach/damping helpers (frame-rate independent)
    level.ts            platform + crystal data for the demo level
    assets.ts           model manifest + useModel() loader
    bvh.ts              three-mesh-bvh helpers for imported models
    cameraState.ts      camera yaw/pitch/distance (mutable, no re-renders)
    playerState.ts      player transform published outside React
  components/
    Scene.tsx           the scene graph
    Player.tsx          character controller
    CameraRig.tsx       camera follow + occlusion
    Level.tsx           platform meshes + colliders + set dressing
    MovingPlatforms.tsx kinematic platform pattern
    Crystals.tsx        pickups (proximity, no physics)
    Lighting.tsx        key/rim/fill rig, shadows
    Effects.tsx         bloom + vignette
    GameDirector.tsx    clock, hotkeys, auto-pause on tab blur
    PerformanceGuard.tsx adaptive DPR + quality downgrade
    GameCanvas.tsx      <Canvas> config, lazy scene, context-loss handling
  ui/                   HUD, menu, pause, results, touch controls
  __tests__/            vitest suites
scripts/
  new-game.mjs          scaffold a project from this template
  optimize-assets.mjs   glTF pipeline
docs/
  ARCHITECTURE.md  ASSETS.md  GAMEPLAY.md  DEPLOY.md
```

## The stack, and why each piece is there

| Piece | Why it's in a game template |
| --- | --- |
| React Three Fiber | Scene as components: state and props, no imperative scene wiring |
| Rapier (`@react-three/rapier`) | Deterministic rigid-body physics, wasm-fast, handles the character |
| `@react-three/postprocessing` | Bloom/vignette — the cheapest way to make emissive read |
| `three-mesh-bvh` | Log-n raycasts; required once you hit real models, not boxes |
| glTF + glTF Transform | One asset format, compressed at build time, loads in seconds |
| zustand | Tiny store for UI state without prop-drilling or context churn |
| Vite + TypeScript (strict) | Instant HMR, `tsc -b` catches the mistakes tests can't |
| Vitest | Fast unit tests for all the logic that doesn't need a GPU |
| Blender (external) | Model/sculpt the world; export `.glb` into `assets-source/` |

## Quality gates

```bash
npm run typecheck   # tsc -b
npm test            # 45 unit tests
npm run build       # tsc -b && vite build
npm run check       # all three
npm run lint        # oxlint
```

## Deploy

`npm run build` emits a static `dist/` with `base: './'`, so it works from a
sub-path or a plain static host: Netlify, Vercel, Cloudflare Pages, S3, GitHub
Pages, a homelab nginx box. See [docs/DEPLOY.md](docs/DEPLOY.md).

## Conventions worth keeping

- **No `StrictMode`.** Double-invoked effects mean duplicate physics worlds,
  WebGL contexts and audio graphs. `src/main.tsx` explains it.
- **Per-frame state does not go in the store.** Positions, velocities and camera
  values live in `playerState.ts` / `cameraState.ts` and are mutated, not
  subscribed to.
- **Pause by pausing physics**, not by unmounting the scene — state survives.
- **Actions, not keys.** Gameplay code asks for `jump`; the input layer decides
  which key or button that is.

Further reading: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) ·
[docs/GAMEPLAY.md](docs/GAMEPLAY.md) ·
[docs/ASSETS.md](docs/ASSETS.md) · [docs/DEPLOY.md](docs/DEPLOY.md).
