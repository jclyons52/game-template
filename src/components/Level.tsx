import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { CONFIG } from '../game.config'
import { PLATFORMS, platformTop } from '../game/level'

/**
 * Static world geometry.
 *
 * Every platform in `level.ts` becomes a box mesh plus a matching cuboid
 * collider on ONE fixed rigid body — cheap, exact and easy to reason about.
 * No mesh-derived colliders here: `colliders={false}` on the body keeps the
 * assembly explicit.
 */
export function Level() {
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {PLATFORMS.map((platform) => (
          <CuboidCollider
            key={platform.id}
            args={[platform.size[0] / 2, platform.size[1] / 2, platform.size[2] / 2]}
            position={platform.position}
            friction={0.8}
            restitution={0}
          />
        ))}
      </RigidBody>

      <group>
        {PLATFORMS.map((platform) => (
          <mesh key={platform.id} position={platform.position} castShadow receiveShadow>
            <boxGeometry args={platform.size} />
            <meshStandardMaterial
              color={platform.color}
              roughness={0.82}
              metalness={0.08}
              emissive={platform.glow ?? '#000000'}
              emissiveIntensity={platform.glow ? 0.5 : 0}
            />
          </mesh>
        ))}
      </group>

      <Decor />
    </>
  )
}

/** Purely visual set dressing — no colliders, so it can never block a jump. */
function Decor() {
  const shrine = PLATFORMS.find((p) => p.id === 'shrine')
  const shrineTop = shrine ? platformTop(shrine) : 0
  const shrineZ = shrine ? shrine.position[2] : 0

  return (
    <group>
      {/* Floating-island skirt under the hub */}
      <mesh position={[0, -13, 0]} castShadow receiveShadow>
        <coneGeometry args={[22, 24, 7, 1]} />
        <meshStandardMaterial color="#1a2138" roughness={1} metalness={0} flatShading />
      </mesh>

      {/* Water / void plane the player falls into */}
      <mesh position={[0, CONFIG.world.waterY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color="#08122b" roughness={0.15} metalness={0.7} transparent opacity={0.92} />
      </mesh>

      {/* Shrine halo */}
      <mesh position={[0, shrineTop + 0.9, shrineZ]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.2, 0.06, 8, 48]} />
        <meshStandardMaterial color="#8b6cff" emissive="#8b6cff" emissiveIntensity={2} />
      </mesh>

      {/* Scattered debris for depth cues */}
      {[
        [14, 3.5, 16],
        [-15, 4.2, -14],
        [22, 6, 12],
        [-24, 5.5, -6],
        [8, 8.5, -30],
        [-9, 7.2, 24],
      ].map(([x, y, z], index) => (
        <mesh
          key={index}
          position={[x, y, z]}
          rotation={[index * 0.7, index * 1.3, index * 0.4]}
          castShadow
        >
          <dodecahedronGeometry args={[0.9 + (index % 3) * 0.5, 0]} />
          <meshStandardMaterial color="#2a3352" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}
