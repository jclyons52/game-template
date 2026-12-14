import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { MOVING_PLATFORMS } from '../game/level'

/**
 * Kinematic platforms.
 *
 * `kinematicPositionBased` means the physics engine moves the body for you and
 * drags whatever is standing on it — no manual carrying logic. Drive it with
 * `setNextKinematicTranslation`, never `setTranslation`.
 */
export function MovingPlatforms() {
  return (
    <>
      {MOVING_PLATFORMS.map((platform) => (
        <MovingPlatform key={platform.id} def={platform} />
      ))}
    </>
  )
}

function MovingPlatform({ def }: { def: (typeof MOVING_PLATFORMS)[number] }) {
  const body = useRef<RapierRigidBody>(null)

  useFrame(({ clock }) => {
    const rigid = body.current
    if (!rigid) return
    const t = (clock.elapsedTime % def.period) / def.period
    // Smooth back-and-forth (cosine ease) between `from` and `to`.
    const eased = 0.5 - 0.5 * Math.cos(t * Math.PI * 2)
    rigid.setNextKinematicTranslation({
      x: def.from[0] + (def.to[0] - def.from[0]) * eased,
      y: def.from[1] + (def.to[1] - def.from[1]) * eased,
      z: def.from[2] + (def.to[2] - def.from[2]) * eased,
    })
  })

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders="cuboid" position={def.from} friction={1}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={def.size} />
        <meshStandardMaterial color="#5b6b96" roughness={0.5} metalness={0.4} emissive="#1d3a6b" emissiveIntensity={0.6} />
      </mesh>
    </RigidBody>
  )
}
