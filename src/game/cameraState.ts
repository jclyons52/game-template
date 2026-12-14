import { CONFIG } from '../game.config'

/**
 * Camera orientation lives outside React: the player needs the yaw every
 * physics step, and re-rendering the scene 60 times a second to share it would
 * be wasteful. Mutate it, read it — no subscriptions.
 */
export interface CameraState {
  yaw: number
  pitch: number
  distance: number
  /** True while the player is dragging to look around. */
  dragging: boolean
}

export const cameraState: CameraState = {
  yaw: 0,
  pitch: CONFIG.camera.pitch,
  distance: CONFIG.camera.distance,
  dragging: false,
}

export function resetCameraState(): void {
  cameraState.yaw = 0
  cameraState.pitch = CONFIG.camera.pitch
  cameraState.distance = CONFIG.camera.distance
  cameraState.dragging = false
}

export function clampPitch(pitch: number): number {
  return Math.min(CONFIG.camera.maxPitch, Math.max(CONFIG.camera.minPitch, pitch))
}

export function clampDistance(distance: number): number {
  return Math.min(CONFIG.camera.maxDistance, Math.max(CONFIG.camera.minDistance, distance))
}
