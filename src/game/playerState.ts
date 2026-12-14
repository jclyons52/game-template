import { Vector3 } from 'three'
import type { Collider } from '@dimforge/rapier3d-compat'

/**
 * The player's live transform, shared outside React so systems like the
 * crystal pickups and the camera can read it each frame without causing
 * re-renders.
 */
export const playerPos = new Vector3()
export const playerVel = new Vector3()
export const playerState = {
  grounded: false,
  gliding: false,
  /** Unit direction the character is facing (XZ plane). */
  facing: new Vector3(0, 0, 1),
}

/**
 * The player's collider, published so the camera can exclude it when it raycasts
 * for walls. Null until the first physics step.
 */
export const playerRefs: { collider: Collider | null } = { collider: null }

export function resetPlayerState(position: Vector3): void {
  playerPos.copy(position)
  playerVel.set(0, 0, 0)
  playerState.grounded = false
  playerState.gliding = false
  playerState.facing.set(0, 0, 1)
}
