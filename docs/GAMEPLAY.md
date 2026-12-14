# Adding gameplay

Recipes for the things you will actually do first. Each one is a handful of
lines because the systems are already in place.

## Add a new pickup

1. Put the position in `src/game/level.ts` (`CRYSTALS` — or give the template a
   second array, e.g. `HEALTH_PACKS`).
2. Duplicate the proximity check in `components/Crystals.tsx` and call a new
   store action.
3. Add the action to `store.ts`:

```ts
heal: (index) => {
  const { phase, health } = get()
  if (phase !== 'playing') return
  set({ health: Math.min(100, health + 25) })
  sfx.play('collect')
},
```

Rule of thumb: pickups that only affect UI state go through the store; pickups
with physical presence get a Rapier `sensor` collider instead.

## Add a hazard (spikes, lava, a laser)

```tsx
<RigidBody type="fixed" colliders={false}>
  <CuboidCollider
    args={[2, 0.2, 2]}
    position={[6, 0.2, -12]}
    sensor
    onIntersectionEnter={() => useGameStore.getState().penaliseFall()}
  />
</RigidBody>
```

`onIntersectionEnter` fires on the collider; sensors don't push the player, so
you decide the consequence. `penaliseFall()` already charges time and ends the
run at zero — rename it if it becomes "take damage".

## Add a moving platform

`components/MovingPlatforms.tsx` is the pattern: a `kinematicPosition` body
driven with `setNextKinematicTranslation`. Add an entry to `MOVING_PLATFORMS` in
`level.ts` with `from`, `to` and a `period`, and the component animates it. The
player is carried automatically because the body is kinematic.

Never drive a kinematic platform with `setTranslation` — it teleports without
velocity, so anything standing on it won't be carried.

## Add a new input action

1. Add the name to the `Action` union in `src/game/input.ts`.
2. Add its key codes to `KEY_MAP`.
3. Read it: `input.consume('dash')` for a one-shot, `input.held('dash')` for a
   hold.
4. Add a touch button in `ui/TouchControls.tsx` calling `input.pressAction('dash')`
   / `releaseAction('dash')`.
5. Add a case to `src/__tests__/input.test.ts`.

Gameplay code should never look at `KeyboardEvent` — that's what keeps the
gamepad layer a 30-line addition later.

## Add a screen

1. Add the phase to `GamePhase` and to `TRANSITIONS` in `stateMachine.ts`.
2. Write the component in `src/ui/`.
3. Switch on the phase in `ui/Overlay.tsx`.
4. Move the store out of `playing` with an action that calls `assertTransition`.

If the new screen pauses the world, nothing else is needed — `<Physics paused>`
follows `phase !== 'playing'`.

## Change the level layout

Everything is in `src/game/level.ts`: `PLATFORMS` (boxes), `CRYSTALS`
(positions), `MOVING_PLATFORMS`, `SPAWN`. Run `npm test` afterwards — the level
tests assert that crystals sit above reachable platforms, that spawn has
headroom, and that no platform is stranded further than a jump away:

```
platform step-c is unreachable from anything else
crystal at 12,4,-8 has no platform under it
```

That is the cheapest level-design review you will ever get.

## Tune the feel

`src/game.config.ts`, in this order of impact:

| Knob | Effect |
| --- | --- |
| `player.moveSpeed` / `sprintSpeed` | overall pace |
| `player.jumpSpeed` + `world.gravity` | jump height and hang time (`h = v²/2g`) |
| `player.groundAccel` | snappy vs ice-skating |
| `player.coyoteTime` / `jumpBuffer` | forgiveness (0.1 s is a good default) |
| `camera.followDamp` | camera lag; too low feels drunk, too high feels rigid |
| `camera.distance` / `pitch` | framing |

Change one number at a time and play it. A "feel" pass of ten minutes beats an
hour of guessing.

## Add sound

`src/game/audio.ts` synthesises everything from oscillators — no files, instant
boot. To use real samples, keep the `Sfx` interface and swap `play()` for Howler
or a decoded `AudioBuffer`; call sites don't change.

## Save something new

Add the field to `SaveData` in `types.ts`, give it a default in `save.ts`, clamp
it in `parseSave`, and bump `SAVE_VERSION`. The parser merges into defaults, so
old saves keep working — that's the point of writing it defensively.
