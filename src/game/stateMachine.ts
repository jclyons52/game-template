import type { GamePhase } from './types'

/**
 * Legal phase transitions.
 *
 * Keeping this declarative means a menu can never start a run that is already
 * over, and a pause can never resurrect a finished run — the bugs that come
 * from sprinkling `phase = 'x'` assignments around.
 */
export const TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  menu: ['playing'],
  playing: ['paused', 'over', 'won', 'menu'],
  paused: ['playing', 'menu'],
  over: ['playing', 'menu'],
  won: ['playing', 'menu'],
}

export function canTransition(from: GamePhase, to: GamePhase): boolean {
  return TRANSITIONS[from].includes(to)
}

export class IllegalTransitionError extends Error {
  constructor(from: GamePhase, to: GamePhase) {
    super(`Illegal phase transition: ${from} -> ${to}`)
    this.name = 'IllegalTransitionError'
  }
}

/** Throws unless the transition is legal, then returns the new phase. */
export function assertTransition(from: GamePhase, to: GamePhase): GamePhase {
  if (!canTransition(from, to)) throw new IllegalTransitionError(from, to)
  return to
}

/** True while the simulation should be running. */
export function isRunActive(phase: GamePhase): boolean {
  return phase === 'playing'
}

/** True when the player is looking at a menu-like overlay. */
export function isOverlayPhase(phase: GamePhase): boolean {
  return phase !== 'playing'
}
