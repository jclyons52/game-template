import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { Vector3 } from 'three'
import { CRYSTALS } from '../game/level'
import { playerPos } from '../game/playerState'
import { useGameStore } from '../game/store'

const PICKUP_RADIUS = 1.6
const HALF_HEIGHT = 0.45

/**
 * Collectible crystals.
 *
 * Collection is a squared-distance check against the shared `playerPos` —
 * about 2 µs for the whole level and zero React updates. Individual meshes are
 * fine at this count; switch to `<Instances>` from drei (and an integer buffer
 * for `collected`) past a few hundred.
 */
export function Crystals() {
  const collected = useGameStore((s) => s.collected)
  const group = useRef<Group>(null)
  const meshes = useRef<Array<Mesh | null>>([])
  const probe = useRef(new Vector3())

  useFrame(({ clock }) => {
    const time = clock.elapsedTime

    for (let i = 0; i < CRYSTALS.length; i++) {
      const mesh = meshes.current[i]
      if (!mesh) continue
      mesh.rotation.y = time * 1.4 + i * 0.7
      mesh.position.y = CRYSTALS[i][1] + Math.sin(time * 2 + i) * 0.14
    }

    const store = useGameStore.getState()
    if (store.phase !== 'playing') return
    probe.current.copy(playerPos)

    for (let i = 0; i < CRYSTALS.length; i++) {
      if (store.collected[i]) continue
      const [x, y, z] = CRYSTALS[i]
      const dx = probe.current.x - x
      const dy = probe.current.y - y
      const dz = probe.current.z - z
      if (dx * dx + dy * dy + dz * dz <= PICKUP_RADIUS * PICKUP_RADIUS) store.collectCrystal(i)
    }
  })

  return (
    <group ref={group}>
      {CRYSTALS.map(([x, y, z], index) => (
        <mesh
          key={index}
          ref={(node) => {
            meshes.current[index] = node
          }}
          position={[x, y, z]}
          visible={!collected[index]}
          castShadow
        >
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial
            color="#7de8ff"
            emissive="#3fd9ff"
            emissiveIntensity={1.8}
            roughness={0.1}
            metalness={0.3}
            transparent
            opacity={0.94}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Beam markers so a crystal is visible from across the map. */
export function CrystalBeacons() {
  const collected = useGameStore((s) => s.collected)
  return (
    <group>
      {CRYSTALS.map(([x, y, z], index) =>
        collected[index] ? null : (
          <mesh key={index} position={[x, y - HALF_HEIGHT - 0.4, z]}>
            <cylinderGeometry args={[0.05, 0.05, 1.2, 6, 1, true]} />
            <meshBasicMaterial color="#3fd9ff" transparent opacity={0.18} />
          </mesh>
        ),
      )}
    </group>
  )
}
