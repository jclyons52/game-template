import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier'
import type { Group } from 'three'
import { CONFIG } from '../game.config'
import { cameraState } from '../game/cameraState'
import { approach, approachAngle } from '../game/math'
import { input } from '../game/input'
import { playerPos, playerRefs, playerState, playerVel } from '../game/playerState'
import { sfx } from '../game/audio'
import { useGameStore } from '../game/store'
import { SPAWN } from '../game/level'

const HALF_HEIGHT = CONFIG.player.halfHeight
const RADIUS = CONFIG.player.radius
/** Distance from the body centre down to the soles. */
const FOOT_OFFSET = HALF_HEIGHT + RADIUS

/**
 * Third-person character controller.
 *
 * The body is a dynamic rigid body with locked rotations; movement is applied
 * by steering `linvel` inside `useBeforePhysicsStep` so every value is exact at
 * the moment the solver runs, and the feel is frame-rate independent.
 *
 * Deliberate choices worth keeping when you fork this:
 * - a downward ray is the ground check (cheap, and it survives slopes/steps)
 * - coyote time + jump buffering make the controls forgiving without feeling
 *   floaty
 * - glide is "hold jump while falling", the same button as jump
 */
export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const { rapier } = useRapier()

  const dtRef = useRef(1 / 60)
  const phase = useGameStore((s) => s.phase)
  const prevPhase = useRef(phase)
  const state = useRef({
    grounded: false,
    coyote: 0,
    buffer: 0,
    airTime: 0,
    jumping: false,
    gliding: false,
    facing: 0,
  })

  // Capture the frame delta before the physics step (priority -1 runs first).
  useFrame((_, delta) => {
    dtRef.current = Math.min(delta, 1 / 20)
  }, -1)

  // Every fresh run starts at SPAWN; resuming from pause must not teleport.
  useEffect(() => {
    const previous = prevPhase.current
    prevPhase.current = phase
    if (phase !== 'playing' || previous === 'playing' || previous === 'paused') return

    const rigid = body.current
    if (!rigid) return
    rigid.setTranslation({ x: SPAWN[0], y: SPAWN[1], z: SPAWN[2] }, true)
    rigid.setLinvel({ x: 0, y: 0, z: 0 }, true)
    const s = state.current
    s.coyote = 0
    s.buffer = 0
    s.airTime = 0
    s.jumping = false
    s.gliding = false
    playerPos.set(SPAWN[0], SPAWN[1], SPAWN[2])
  }, [phase])

  useBeforePhysicsStep((physicsWorld) => {
    const rigid = body.current
    if (!rigid) return

    const store = useGameStore.getState()
    const s = state.current
    const dt = dtRef.current

    if (store.phase !== 'playing') return

    const position = rigid.translation()
    const collider = rigid.collider(0)
    if (collider) playerRefs.collider = collider

    // --- ground probe -----------------------------------------------------
    const ray = new rapier.Ray(
      { x: position.x, y: position.y, z: position.z },
      { x: 0, y: -1, z: 0 },
    )
    const hit = physicsWorld.castRay(ray, FOOT_OFFSET + 0.18, true, undefined, undefined, collider)
    const grounded = hit !== null && hit.timeOfImpact <= FOOT_OFFSET + 0.12

    if (grounded && !s.grounded) sfx.play('land')
    s.grounded = grounded
    s.coyote = grounded ? CONFIG.player.coyoteTime : Math.max(0, s.coyote - dt)
    s.airTime = grounded ? 0 : s.airTime + dt

    // --- jump (buffered + coyote) ----------------------------------------
    if (input.consume('jump')) s.buffer = CONFIG.player.jumpBuffer
    else s.buffer = Math.max(0, s.buffer - dt)

    if (s.buffer > 0 && s.coyote > 0) {
      const velocity = rigid.linvel()
      rigid.setLinvel({ x: velocity.x, y: CONFIG.player.jumpSpeed, z: velocity.z }, true)
      s.buffer = 0
      s.coyote = 0
      s.airTime = 0
      s.jumping = true
      sfx.play('jump')
    }

    // --- horizontal steering ---------------------------------------------
    const move = input.getMove()
    const hasInput = move.x !== 0 || move.y !== 0
    const sprinting = input.held('sprint')

    const forwardX = -Math.sin(cameraState.yaw)
    const forwardZ = -Math.cos(cameraState.yaw)
    const rightX = Math.cos(cameraState.yaw)
    const rightZ = -Math.sin(cameraState.yaw)

    let dirX = forwardX * move.y + rightX * move.x
    let dirZ = forwardZ * move.y + rightZ * move.x
    const magnitude = Math.hypot(dirX, dirZ)
    if (magnitude > 1) {
      dirX /= magnitude
      dirZ /= magnitude
    }
    if (hasInput) s.facing = Math.atan2(dirX, dirZ)

    const current = rigid.linvel()
    const gliding = !grounded && current.y < 0 && input.held('jump') && s.airTime > CONFIG.player.glideDelay
    const speed =
      (sprinting ? CONFIG.player.sprintSpeed : CONFIG.player.moveSpeed) +
      (gliding ? CONFIG.player.glideDrift : 0)

    const rate = grounded ? CONFIG.player.groundAccel : CONFIG.player.airAccel
    const vx = approach(current.x, dirX * speed, rate, dt)
    const vz = approach(current.z, dirZ * speed, rate, dt)
    let vy = current.y

    // Variable jump height: cut the rise once, on release.
    if (s.jumping && vy > 0 && !input.held('jump')) {
      vy *= CONFIG.player.jumpCut
      s.jumping = false
    }
    if (grounded) s.jumping = false

    if (gliding) {
      vy = approach(vy, -CONFIG.player.glideFallSpeed, 10, dt)
      if (!s.gliding) sfx.play('glide')
    }
    s.gliding = gliding

    rigid.setLinvel({ x: vx, y: vy, z: vz }, true)

    if (import.meta.env.DEV) {
      ;(window as unknown as Record<string, unknown>).__playerDebug = {
        phase: store.phase,
        dt,
        move: { ...move },
        dir: { x: dirX, z: dirZ },
        set: { x: vx, y: vy, z: vz },
        grounded,
        gliding,
        yaw: cameraState.yaw,
      }
    }

    // --- void ------------------------------------------------------------
    if (position.y < CONFIG.player.respawnBelowY) {
      rigid.setTranslation({ x: SPAWN[0], y: SPAWN[1], z: SPAWN[2] }, true)
      rigid.setLinvel({ x: 0, y: 0, z: 0 }, true)
      s.airTime = 0
      store.penaliseFall()
    }

    playerState.grounded = grounded
    playerState.gliding = gliding
    playerState.facing.set(Math.sin(s.facing), 0, Math.cos(s.facing))
    playerVel.set(vx, vy, vz)
  })

  // Publish the post-step transform and animate the character.
  useFrame((frame, delta) => {
    const rigid = body.current
    if (!rigid) return
    const position = rigid.translation()
    playerPos.set(position.x, position.y, position.z)

    const group = visual.current
    if (group) {
      group.rotation.y = approachAngle(group.rotation.y, state.current.facing, CONFIG.player.turnRate, delta)
      group.position.y = playerState.grounded ? Math.sin(frame.clock.elapsedTime * 3) * 0.02 : 0
    }
    const wings = ring.current
    if (wings) {
      wings.visible = state.current.gliding
      const pulse = 1 + Math.sin(frame.clock.elapsedTime * 12) * 0.06
      wings.scale.setScalar(pulse)
    }
  }, 1)

  return (
    <RigidBody
      ref={body}
      position={SPAWN}
      colliders={false}
      lockRotations
      canSleep={false}
      ccd
      linearDamping={0}
      angularDamping={1}
    >
      <CapsuleCollider args={[HALF_HEIGHT, RADIUS]} friction={0.35} restitution={0} />

      <group ref={visual}>
        {/* Body */}
        <mesh castShadow receiveShadow>
          <capsuleGeometry args={[RADIUS, HALF_HEIGHT * 2, 6, 14]} />
          <meshStandardMaterial color="#e8f4ff" roughness={0.35} metalness={0.25} emissive="#2a4a6b" emissiveIntensity={0.6} />
        </mesh>
        {/* Visor — shows which way the character faces */}
        <mesh position={[0, 0.28, RADIUS * 0.92]} castShadow>
          <boxGeometry args={[0.34, 0.12, 0.08]} />
          <meshStandardMaterial color="#0b1220" emissive="#5ef2ff" emissiveIntensity={2.2} roughness={0.2} />
        </mesh>
        {/* Glide wings, only visible mid-glide */}
        <group ref={ring} position={[0, 0.15, 0]} visible={false}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.62, 0.035, 8, 32]} />
            <meshStandardMaterial color="#5ef2ff" emissive="#5ef2ff" emissiveIntensity={2.4} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0.1]}>
            <planeGeometry args={[1.5, 0.5]} />
            <meshBasicMaterial color="#5ef2ff" transparent opacity={0.16} side={2} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  )
}
