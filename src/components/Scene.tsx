import { Preload, Stars } from '@react-three/drei'
import { useEffect } from 'react'
import { CONFIG, GRAVITY } from '../game.config'
import { Physics, useRapier } from '@react-three/rapier'
import { useGameStore } from '../game/store'
import { CameraRig } from './CameraRig'
import { CrystalBeacons, Crystals } from './Crystals'
import { Effects } from './Effects'
import { GameDirector } from './GameDirector'
import { Level } from './Level'
import { Lighting } from './Lighting'
import { MovingPlatforms } from './MovingPlatforms'
import { PerformanceGuard } from './PerformanceGuard'
import { Player } from './Player'

/**
 * Scene graph. Physics is paused whenever the player is not in a run, which
 * freezes the world but keeps its state — the cheapest correct pause.
 */
export function Scene() {
  const phase = useGameStore((s) => s.phase)
  const quality = useGameStore((s) => s.save.settings.quality)

  return (
    <>
      <color attach="background" args={[CONFIG.world.sky]} />
      <fog attach="fog" args={[CONFIG.world.horizon, CONFIG.world.fogNear, CONFIG.world.fogFar]} />

      <Lighting />
      <Stars radius={180} depth={70} count={1400} factor={4} saturation={0} fade speed={0.6} />

      <Physics
        gravity={GRAVITY}
        paused={phase !== 'playing'}
        timeStep={1 / 60}
        interpolate
        maxCcdSubsteps={2}
      >
        <Level />
        <MovingPlatforms />
        <Player />
        <DevBridge />
        {/* Inside <Physics> so it can raycast for wall occlusion. */}
        <CameraRig />
      </Physics>

      <Crystals />
      <CrystalBeacons />
      <GameDirector />
      {CONFIG.quality[quality].bloom ? <Effects /> : null}
      <PerformanceGuard />
      <Preload all />
    </>
  )
}

/**
 * Dev-only handle on the physics world, so you can inspect colliders from the
 * console: `__rapierWorld.colliders.forEach(c => console.log(c.handle, c.translation()))`.
 * Stripped from production builds.
 */
function DevBridge() {
  const { world, rapier } = useRapier()
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const target = window as unknown as Record<string, unknown>
    target.__rapierWorld = world
    target.__rapier = rapier
  }, [world, rapier])
  return null
}
