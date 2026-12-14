/** Small, dependency-free math helpers used by the simulation. */

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

/** 0 at `edge0`, 1 at `edge1`, smooth in between. */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0 || 1e-6), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * Frame-rate independent approach to a target.
 *
 * `rate` is roughly "how many times per second the gap closes by ~63%".
 * Unlike `lerp(current, target, 0.1)` this behaves identically at 30, 60 and
 * 144 fps — the single most common source of "it feels different on my
 * monitor" bugs.
 */
export function approach(current: number, target: number, rate: number, dt: number): number {
  if (rate <= 0) return target
  return current + (target - current) * (1 - Math.exp(-rate * dt))
}

/** Wrap an angle into (-PI, PI]. */
export function shortestAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

/** Approach an angle along the shortest arc. */
export function approachAngle(current: number, target: number, rate: number, dt: number): number {
  return current + shortestAngle(target - current) * (1 - Math.exp(-rate * dt))
}

/** Linear interpolation without clamping. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}
