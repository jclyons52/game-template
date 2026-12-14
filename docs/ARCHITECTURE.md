# Architecture

## Layers

```
DOM / CSS UI          src/ui/*            menus, HUD, touch controls
      │ reads store, dispatches actions
React state           src/game/store.ts   zustand: phase, score, time, settings, save
      │ actions
Pure game logic       stateMachine, scoring, save, level, math   (all unit tested)
      │ read by
Three/R3F scene       src/components/*    scene graph + simulation
      │ per-frame state
Mutable refs          src/game/playerState.ts, cameraState.ts, input.ts
      │ reads/writes
Rapier world          @react-three/rapier physics
```

The important line is between the store and the mutable refs. Anything the UI
displays is in the store. Anything that changes every frame is not.

## Frame order

R3F runs `useFrame` callbacks in priority order, and Rapier steps inside its own
callback. The template uses the order deliberately:

| Priority | Registered by | Does |
| --- | --- | --- |
| `-1` | `Player` | records the frame delta before physics runs |
| `0` | `Physics` (Rapier) | steps the world; `useBeforePhysicsStep` hooks run here |
| `1` | `Player` | publishes the post-step position, animates the character |
| `2` | `CameraRig` | follows the new position, tests occlusion |
| `5` | `GameDirector` | ticks the clock, consumes pause/restart, clears input edges |
| last | `Crystals`, `MovingPlatforms` | proximity checks and kinematic motion |

Consequences worth knowing:

- the controller writes velocities *inside* the physics step, so what the solver
  sees is exactly what was computed — no one-frame lag;
- nothing else can consume a `pause` press before `GameDirector` sees it;
- input edges are cleared at the end of the frame, so a keypress can never be
  handled twice (`input.endFrame()`).

## Phases

`src/game/stateMachine.ts` declares the only legal transitions:

```
menu ⇄ playing ⇄ paused
        │  ╰──────────► over ⇄ menu
        ╰─────────────► won  ⇄ menu
```

`assertTransition` throws on anything else; the store calls it on every phase
change, so an illegal move is a loud bug in development rather than a weird
state in production. `playing → playing` is deliberately illegal, which is why
`startRun()` cannot wipe a run that is already in progress.

## Why zustand + mutable refs

React re-rendering at 60 fps is the classic R3F performance trap. Two rules avoid
it entirely:

1. per-frame numbers (position, velocity, yaw) live in module-level objects and
   are mutated;
2. the store only changes when something a human would notice changes.

The clock is the interesting case: `tick(dt)` decrements `timeLeft` every frame
but only writes to the store when the value crosses a 0.1 s boundary. The HUD
therefore paints ~10 times per second instead of 60, and the timer still reads
smoothly.

## Level as data

`src/game/level.ts` exports plain arrays. Colliders and meshes are both derived
from them, so a designer edits numbers, never components. The test suite then
asserts design invariants — every crystal has a platform underneath within jump
reach, spawn has headroom, every platform is reachable from another — which is
what catches a typo that would make a run impossible.

## Physics choices

- **Dynamic body + manual velocity** (not a kinematic character controller).
  Trade-off: you get moving platforms, pushing objects and reals physics for
  free; you give up built-in autostep. Ledges here are meant to be jumped.
- **One fixed rigid body** holds every platform collider: fewer broad-phase
  entries, and it can never be pushed.
- **Ground check by downward ray**, not collision counters: it survives slopes,
  seams and platform edges and costs one cast.
- **Physics pauses, not unmounts.** `<Physics paused>` freezes the world and
  keeps its state, so pause/resume is instant and cannot corrupt positions.

If you later need stairs you can walk up, swap `Player` for Rapier's
`KinematicCharacterController` (`world.createCharacterController(0.02)` with
`enableAutostep`), but you also take on carrying passengers on moving platforms
by hand.

## Testing strategy

Everything with branching logic is pure and testable in node — no DOM, no GPU,
148 ms for the suite:

- `stateMachine.test.ts` — the transition table, including the illegal ones
- `save.test.ts` — corrupt JSON, hostile values, blocked storage, round-trip
- `input.test.ts` — bindings, movement vectors, edge vs level triggers
- `scoring.test.ts` — score/bonus maths and the damping helpers
- `store.test.ts` — full run lifecycle: start, collect, win, timeout, restart
- `level.test.ts` — level-design invariants

Rendering is verified by eye (or a screenshot test later); the simulator is
verified by tests.

## Performance notes

- `dpr` is capped by the quality setting and further reduced by `AdaptiveDpr`
  when the frame rate drops.
- `PerformanceMonitor` downgrades to `low` quality once (bloom off, shadows off,
  DPR 1) and never flips back — oscillation looks worse than low quality.
- Shadow map is 2048 over a ±45 unit frustum; widen the frustum and you pay in
  texel size.
- The 3D stack is lazy-loaded and warmed during idle, so the title screen paints
  before three/rapier/wasm are parsed.
- Add geometry with `Instances` (drei) past a few hundred copies; the pickups
  here are individual meshes because 24 cheap octahedrons are cheaper than the
  bookkeeping.
