import { useRef } from 'react'
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import { useGameStore } from '../game/store'

/**
 * Automatic quality floor.
 *
 * One-way only: if the frame rate collapses we drop to `low` once and stay
 * there. Auto-upgrading again is how you get a game that oscillates between
 * two settings every few seconds.
 */
export function PerformanceGuard() {
  const downgraded = useRef(false)

  return (
    <>
      <PerformanceMonitor
        bounds={() => [45, 60]}
        flipflops={3}
        onDecline={() => {
          if (downgraded.current) return
          downgraded.current = true
          const store = useGameStore.getState()
          if (store.save.settings.quality !== 'low') store.updateSettings({ quality: 'low' })
        }}
      />
      <AdaptiveDpr pixelated />
    </>
  )
}
