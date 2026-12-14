import { CONFIG } from '../game.config'
import { useGameStore } from '../game/store'
import type { Quality } from '../game.config'

/**
 * Lighting rig: one shadow-casting key light, a cool rim light for silhouette,
 * and hemisphere fill. Three lights is roughly the point where a stylised scene
 * stops needing more — extra lights cost a shader recompile and a fragment pass
 * each.
 */
export function Lighting() {
  const quality = useGameStore((s) => s.save.settings.quality) as Quality
  const shadows = CONFIG.quality[quality].shadows

  return (
    <>
      <hemisphereLight args={['#9fc4ff', '#2a2440', 0.85]} />
      <ambientLight intensity={CONFIG.world.ambient} color="#cfe0ff" />

      <directionalLight
        position={[24, 34, 18]}
        intensity={2.4}
        color="#fff2d8"
        castShadow={shadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={1}
        shadow-camera-far={110}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={2.5}
      />

      <directionalLight position={[-18, 12, -24]} intensity={0.8} color="#5a86ff" />
      {/* Fill from behind the camera so silhouettes never merge into the void. */}
      <directionalLight position={[-6, 9, 22]} intensity={0.5} color="#8fb6ff" />
      <pointLight position={[0, 7, -29.5]} intensity={10} distance={26} color="#8b6cff" />
    </>
  )
}
