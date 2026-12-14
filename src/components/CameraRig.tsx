import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { Vector3 } from 'three'
import { CONFIG } from '../game.config'
import { cameraState, clampDistance, clampPitch } from '../game/cameraState'
import { playerPos, playerRefs } from '../game/playerState'
import { useGameStore } from '../game/store'

/** How far the camera pulls in from a wall it would otherwise sit inside. */
const WALL_PADDING = 0.35

/**
 * Damped third-person camera.
 *
 * Orbit controllers are wrong for a character game: the camera must follow the
 * player, not the other way around. This rig keeps a yaw/pitch the player drags,
 * offsets the camera on that sphere, raycasts so a wall can never swallow the
 * view, and damps toward the result — frame-rate independent, so 30 fps and
 * 144 fps behave identically.
 *
 * Must live inside <Physics> so it can reach the rapier world.
 */
export function CameraRig() {
  const { camera, gl } = useThree()
  const { world, rapier } = useRapier()
  const target = useRef(new Vector3(0, 1.1, 0))
  const smoothedTarget = useRef(new Vector3(0, 1.1, 0))
  const desired = useRef(new Vector3())
  const direction = useRef(new Vector3())
  const distance = useRef(CONFIG.camera.distance)
  const phase = useGameStore((s) => s.phase)

  // Pointer drag / wheel looks after the camera (mouse and touch).
  useEffect(() => {
    const element = gl.domElement
    let pointerId: number | null = null
    let lastX = 0
    let lastY = 0

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      pointerId = event.pointerId
      lastX = event.clientX
      lastY = event.clientY
      cameraState.dragging = true
      element.setPointerCapture(event.pointerId)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (pointerId !== event.pointerId) return
      const sensitivity = CONFIG.camera.sensitivity * useGameStore.getState().save.settings.sensitivity
      const deltaX = event.clientX - lastX
      const deltaY = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY
      cameraState.yaw -= deltaX * sensitivity
      cameraState.pitch = clampPitch(cameraState.pitch + deltaY * sensitivity * 0.8)
    }

    const endDrag = (event: PointerEvent) => {
      if (pointerId !== event.pointerId) return
      pointerId = null
      cameraState.dragging = false
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      cameraState.distance = clampDistance(cameraState.distance + event.deltaY * CONFIG.camera.zoomSpeed)
    }

    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerup', endDrag)
    element.addEventListener('pointercancel', endDrag)
    element.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', endDrag)
      element.removeEventListener('pointercancel', endDrag)
      element.removeEventListener('wheel', onWheel)
      cameraState.dragging = false
    }
  }, [gl])

  useFrame((_, delta) => {
    // On the menu, slowly turntable around the hub so the scene feels alive.
    if (phase === 'menu') cameraState.yaw += delta * 0.1

    if (phase === 'menu') {
      target.current.set(0, 2.4, 0)
    } else {
      target.current.set(playerPos.x, playerPos.y + CONFIG.camera.lookAtHeight, playerPos.z)
    }

    const { yaw, pitch } = cameraState
    direction.current
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .normalize()

    // Occlusion: shorten the boom until it clears the wall behind the player.
    let allowed = cameraState.distance
    if (playerRefs.collider) {
      const ray = new rapier.Ray(target.current, direction.current)
      const hit = world.castRay(ray, cameraState.distance, true, undefined, undefined, playerRefs.collider)
      if (hit) allowed = Math.max(1.6, hit.timeOfImpact - WALL_PADDING)
    }

    // Snap inward, ease outward — the standard trick that stops the camera
    // from lurching every time it clips a corner.
    const ease = allowed < distance.current ? 1 : 1 - Math.exp(-4 * delta)
    distance.current += (allowed - distance.current) * ease

    desired.current.copy(target.current).addScaledVector(direction.current, distance.current)

    const follow = 1 - Math.exp(-CONFIG.camera.followDamp * delta)
    const look = 1 - Math.exp(-CONFIG.camera.lookDamp * delta)

    camera.position.lerp(desired.current, follow)
    smoothedTarget.current.lerp(target.current, look)
    camera.lookAt(smoothedTarget.current)
  }, 2)

  return null
}
