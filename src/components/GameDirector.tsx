import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { input } from '../game/input'
import { useGameStore } from '../game/store'

/**
 * Frame-level conductor: the only place that ticks the clock and reads global
 * hotkeys. Keeping it separate from React event handlers means pause/restart
 * behave identically for keyboard, touch and gamepad.
 *
 * Priority 5 puts it after the physics step, so nothing else can consume an
 * action before it is seen here.
 */
export function GameDirector() {
  useFrame((_, delta) => {
    const store = useGameStore.getState()

    if (store.phase === 'playing') store.tick(delta)

    if (input.consume('pause')) {
      if (store.phase === 'playing') store.pause()
      else if (store.phase === 'paused') store.resume()
    }

    if (input.consume('restart')) {
      if (store.phase === 'over' || store.phase === 'won') store.startRun()
      else if (store.phase === 'playing') store.startRun()
    }

    input.endFrame()
  }, 5)

  // Losing focus or switching tabs must never cost the player their run.
  useEffect(() => {
    const onHidden = () => {
      if (document.hidden && useGameStore.getState().phase === 'playing') useGameStore.getState().pause()
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => document.removeEventListener('visibilitychange', onHidden)
  }, [])

  return null
}
