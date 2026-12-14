import { Suspense, lazy, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { CONFIG } from '../game.config'
import { useGameStore } from '../game/store'

// The 3D stack (three + rapier + wasm) is ~1 MB gzipped. Loading it lazily keeps
// the title screen instant, then warms it during idle time so "Start run" is
// already ready.
const Scene = lazy(() => import('./Scene').then((module) => ({ default: module.Scene })))

export function GameCanvas() {
  const quality = useGameStore((s) => s.save.settings.quality)
  const qualitySettings = CONFIG.quality[quality]
  const [contextLost, setContextLost] = useState(false)

  useEffect(() => {
    const warm = () => void import('./Scene')
    const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 400))
    idle(warm)
  }, [])

  if (contextLost) {
    return (
      <div className="canvas-error">
        <p>WebGL context lost.</p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    )
  }

  return (
    <Canvas
      shadows={qualitySettings.shadows}
      dpr={[1, qualitySettings.dpr]}
      camera={{ fov: CONFIG.camera.fov, near: 0.1, far: 420, position: [0, 9, 16] }}
      gl={{ antialias: qualitySettings.antialias, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', () => setContextLost(true))
      }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  )
}
