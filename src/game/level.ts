/**
 * Level data.
 *
 * Everything here is plain data — geometry, colliders and pickups are all
 * derived from it, so a level designer never touches a component. Swap this
 * file for a JSON/glTF-driven level loader when the game outgrows hand-authored
 * boxes ({@link ./docs/ASSETS.md} explains the glTF path).
 *
 * Coordinates are metres, Y is up. `position` is the centre of the box.
 */

export type Vec3Tuple = [number, number, number]

export interface PlatformDef {
  id: string
  position: Vec3Tuple
  size: Vec3Tuple
  color: string
  /** Emissive tint for glowing pieces (crystal altars, portals, …). */
  glow?: string
}

export interface MovingPlatformDef {
  id: string
  size: Vec3Tuple
  from: Vec3Tuple
  to: Vec3Tuple
  /** Seconds for a full there-and-back cycle. */
  period: number
}

/**
 * Where the player starts, and where they respawn after falling.
 *
 * Kept clear of the temple staircase (which hangs above the +x/+z quadrant) so
 * the first thing a new player does isn't walking into a ledge — see the
 * headroom assertion in `src/__tests__/level.test.ts`.
 */
export const SPAWN: Vec3Tuple = [-7, 3, 7]

const SLATE = '#3b4a70'
const STONE = '#4b5478'
const MOSS = '#3e6159'
const SAND = '#5f5540'
const CRYSTAL_ROCK = '#4b4170'

export const PLATFORMS: PlatformDef[] = [
  // Hub
  { id: 'hub', position: [0, -0.5, 0], size: [26, 1, 26], color: SLATE },

  // Central temple + its spiral staircase
  { id: 'temple', position: [0, 1.5, 0], size: [7, 3, 7], color: STONE },
  { id: 'step-a', position: [5.6, 0.35, 0], size: [2.6, 0.7, 2.6], color: MOSS },
  { id: 'step-b', position: [6.2, 1.05, 3.2], size: [2.6, 0.7, 2.6], color: MOSS },
  { id: 'step-c', position: [6.2, 1.75, 6.4], size: [2.6, 0.7, 2.6], color: MOSS },
  { id: 'step-d', position: [3, 2.45, 6.5], size: [2.6, 0.7, 2.6], color: MOSS },

  // North arm — the shrine
  { id: 'n1', position: [0, 0.6, -17], size: [7, 1.2, 7], color: STONE },
  { id: 'n2', position: [0, 1.8, -23], size: [6, 1.2, 6], color: STONE },
  { id: 'shrine', position: [0, 3, -29.5], size: [8, 1.2, 8], color: CRYSTAL_ROCK, glow: '#0d2a4a' },

  // East arm — the tower
  { id: 'e1', position: [17, 0.6, 0], size: [7, 1.2, 7], color: SAND },
  { id: 'e2', position: [23, 1.8, -5], size: [6, 1.2, 6], color: SAND },
  { id: 'tower', position: [28.5, 3, -10], size: [5, 1.2, 5], color: SAND },

  // West arm — the terraces
  { id: 'w1', position: [-17, 0.6, 2], size: [7, 1.2, 7], color: MOSS },
  { id: 'w2', position: [-23, 1.8, 8], size: [6, 1.2, 6], color: MOSS },

  // South arm
  { id: 's1', position: [0, 0.5, 17], size: [8, 1, 8], color: STONE },
  { id: 's2', position: [-5, 1.6, 23], size: [5, 1, 5], color: STONE },
]

/** Horizontal shuttle — the pattern for any moving/kinematic platform. */
export const MOVING_PLATFORMS: MovingPlatformDef[] = [
  {
    id: 'shuttle',
    size: [3.6, 0.4, 3.6],
    from: [12, 1.4, -20],
    to: [12, 1.4, -8],
    period: 9,
  },
]

/**
 * Pickups, 1.6 m above their home surface. `src/__tests__/level.test.ts`
 * verifies each one is actually reachable from a platform — add crystals
 * freely, the test tells you if you float one out of the world.
 */
export const CRYSTALS: Vec3Tuple[] = [
  // Hub floor
  [0, 1.6, -8],
  [-6, 1.6, -8],
  [6, 1.6, -8],
  [-10, 1.6, 4],
  [10, 1.6, -4],

  // Temple roof
  [0, 4.6, 0],
  [-1.5, 4.6, 1.5],
  [1.5, 4.6, -1.5],

  // North: shrine run
  [0, 2.8, -17],
  [-2, 2.8, -15],
  [0, 4, -23],
  [2, 4, -24],
  [0, 5.2, -29.5],
  [-2.5, 5.2, -28],
  [2.5, 5.2, -31],

  // East: tower
  [17, 2.8, 0],
  [19, 2.8, 2],
  [23, 4, -5],
  [28.5, 5.2, -10],

  // West: terraces
  [-17, 2.8, 2],
  [-23, 4, 8],
  [-21, 4, 10],

  // South
  [0, 2.6, 17],
  [-5, 3.7, 23],
]

/** Top surface height of a platform. */
export function platformTop(platform: PlatformDef): number {
  return platform.position[1] + platform.size[1] / 2
}

/** True when (x, z) sits within `margin` of the platform's top face. */
export function coversXZ(platform: PlatformDef, x: number, z: number, margin = 0): boolean {
  const [px, , pz] = platform.position
  const [sx, , sz] = platform.size
  return x >= px - sx / 2 - margin && x <= px + sx / 2 + margin && z >= pz - sz / 2 - margin && z <= pz + sz / 2 + margin
}
