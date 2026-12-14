import type { Quality } from '../game.config'

/** The finite set of screens the game can be in. */
export type GamePhase = 'menu' | 'playing' | 'paused' | 'over' | 'won'

export interface Vec2 {
  x: number
  y: number
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface Settings {
  quality: Quality
  sfx: boolean
  /** Multiplier applied to camera drag sensitivity. */
  sensitivity: number
}

export interface SaveData {
  version: number
  bestScore: number
  runsPlayed: number
  settings: Settings
}

/** Result of a finished run, shown on the game-over / victory screen. */
export interface RunResult {
  won: boolean
  score: number
  crystals: number
  totalCrystals: number
  timeLeft: number
  bestScore: number
  newBest: boolean
}
