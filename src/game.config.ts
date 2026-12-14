/**
 * Central tuning table.
 *
 * Every number a designer might want to change lives here, not scattered
 * through components. Units are metres and seconds.
 */

export type Quality = 'low' | 'high'

export const CONFIG = {
  player: {
    /** Capsule radius (three.js + rapier must agree). */
    radius: 0.35,
    /** Half of the capsule's cylindrical section (total height = 2*halfHeight + 2*radius). */
    halfHeight: 0.55,
    moveSpeed: 7.5,
    sprintSpeed: 11,
    /** How fast horizontal velocity is driven toward the input direction. */
    groundAccel: 18,
    airAccel: 5,
    jumpSpeed: 9.5,
    /** Fraction of upward velocity kept when the jump key is released early. */
    jumpCut: 0.45,
    /** Grace period to still jump after walking off a ledge. */
    coyoteTime: 0.12,
    /** Grace period to buffer a jump pressed just before landing. */
    jumpBuffer: 0.16,
    /** Terminal fall speed while gliding. */
    glideFallSpeed: 2.4,
    /** Extra horizontal speed while gliding. */
    glideDrift: 2,
    /** Seconds a glide needs to be held before it engages. */
    glideDelay: 0.15,
    turnRate: 14,
    /** Falling below this Y respawns the player at SPAWN. */
    respawnBelowY: -10,
  },

  camera: {
    distance: 9.5,
    minDistance: 5,
    maxDistance: 17,
    pitch: 0.3,
    minPitch: -0.2,
    maxPitch: 1.15,
    lookAtHeight: 1.1,
    followDamp: 8,
    lookDamp: 12,
    /** Radians of yaw per pixel of pointer drag. */
    sensitivity: 0.0042,
    zoomSpeed: 0.0015,
    fov: 55,
  },

  world: {
    gravity: -26,
    fogNear: 45,
    fogFar: 190,
    sky: '#0a1024',
    horizon: '#1d2a4d',
    waterY: -8.5,
    /** Ambient intensity is scaled by quality. */
    ambient: 0.7,
  },

  run: {
    duration: 120,
    crystalValue: 100,
    /** Points per whole second left when the run is won. */
    timeBonusPerSecond: 10,
    /** Seconds removed for falling into the void. */
    fallPenalty: 3,
  },

  quality: {
    low: { dpr: 1, shadows: false, bloom: false, antialias: false },
    high: { dpr: 2, shadows: true, bloom: true, antialias: true },
  },
} as const

/** Physics gravity as rapier/three want it. */
export const GRAVITY: [number, number, number] = [0, CONFIG.world.gravity, 0]
