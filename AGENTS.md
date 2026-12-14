# AGENTS.md

Notes for coding agents (and future me) working in this repository.

## Commands

```bash
npm install
npm run dev              # vite dev server, http://localhost:5173
npm run typecheck        # tsc -b  (strict, noUnusedLocals, erasableSyntaxOnly)
npm test                 # vitest run (45 tests, ~150 ms)
npm run build            # tsc -b && vite build
npm run check            # all of the above, in order
npm run lint             # oxlint
npm run assets:optimize  # assets-source/*.glb -> public/models/*.glb
npm run new-game -- <name> [--install] [--git]
```

Verify a change with `npm run check`. It must be green before you report done.

## Conventions

- **TypeScript strict + `erasableSyntaxOnly`**: no `enum`, no constructor
  parameter properties, `import type` for types (`verbatimModuleSyntax`).
- **Relative imports only** (`../game/store`). No path aliases are configured.
- **Per-frame values never enter the store.** Mutate `playerState.ts`,
  `cameraState.ts`, `input.ts`. Store writes cause React re-renders, which is
  how a 60 fps scene becomes a 25 fps scene.
- **Actions, not keys**, everywhere outside `game/input.ts`.
- **Physics work goes in `useBeforePhysicsStep`**, not `useFrame` — otherwise
  you are one frame behind the solver.
- **Everything the HUD shows comes from a store action**, never from a component
  mutating state directly.
- Comments explain *why* (a decision, a trade-off, a trap). Do not narrate what
  the code obviously does.

## Adding behaviour: where it goes

| Change | File |
| --- | --- |
| Tuning numbers | `src/game.config.ts` |
| Level layout / pickups | `src/game/level.ts` |
| Rules, scoring, win/lose | `src/game/store.ts`, `src/game/scoring.ts` |
| Legal phase changes | `src/game/stateMachine.ts` |
| New input | `src/game/input.ts` (+ `ui/TouchControls.tsx`) |
| New mechanic/component | `src/components/` |
| New screen | `src/ui/` + `ui/Overlay.tsx` |
| Persistence | `src/game/save.ts` (+ bump `SAVE_VERSION`) |

## Traps that have already bitten

1. **StrictMode is off on purpose.** Re-enabling double-mounts the physics world,
   WebGL context and audio graph. If you add it, verify the game still moves.
2. **`@react-three/rapier` `type` is `"kinematicPosition"`**, not
   `"kinematicPositionBased"` (that's the rapier enum name). The older string
   fails typecheck.
3. **`EffectComposer` has no `disableNormalPass`** in postprocessing v3 — it is
   `enableNormalPass={false}` by default.
4. **`CONFIG` is `as const`.** Copy a number out of it into an annotated object
   (e.g. `cameraState`) or TypeScript narrows it to a literal type.
5. **meshopt needs `io.registerDependencies({ 'meshopt.encoder': ... })`** as well
   as `await encoder.ready`, or the writer throws on `encodeGltfBuffer`.
6. **The level tests are design tests.** If one fails after you move a platform,
   the level is wrong, not the test (unless you changed the movement constants).
7. **Camera lives inside `<Physics>`** so it can raycast for occlusion. Moving it
   out breaks `useRapier()`.

## Dev-only hooks (stripped from production builds)

In `npm run dev`, the page exposes:

- `window.__game` — `{ store, getState, playerPos, playerState, cameraState, level, input }`
- `window.__rapierWorld`, `window.__rapier` — live physics world for probing
  colliders (`world.castRay(...)`, `world.bodies.forEach(...)`)
- `window.__playerDebug` — what the controller last fed to the solver
  (`dt`, `move`, `dir`, `set`, `grounded`, `gliding`)

These make headless verification possible: drive input with synthetic key events,
read simulation state, and assert on numbers instead of screenshots.

## When the game "doesn't move" in an automated browser

If `document.visibilityState === 'hidden'`, `requestAnimationFrame` is throttled
to ~1 fps and the physics never steps. Call `Page.bringToFront` (CDP), then check
`document.hidden` before concluding anything is broken.

## Definition of done

- `npm run check` green.
- The thing you changed was exercised in a browser (or by a test) — a claim
  without tool output is a bug.
- Docs updated if you changed a command, a layout, or a convention (README +
  the relevant `docs/*.md`).
- No new dependencies without a reason a reader could repeat.
