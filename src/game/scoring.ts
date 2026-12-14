import { CONFIG } from '../game.config'

/** Points from crystals only. */
export function crystalScore(count: number, value: number = CONFIG.run.crystalValue): number {
  return Math.max(0, Math.floor(count)) * value
}

/** Bonus points for time remaining, awarded only on a win. */
export function timeBonus(secondsLeft: number): number {
  return Math.max(0, Math.floor(secondsLeft)) * CONFIG.run.timeBonusPerSecond
}

/** Total score for a finished run. */
export function runScore(input: { crystals: number; timeLeft: number; won: boolean }): number {
  const base = crystalScore(input.crystals)
  return input.won ? base + timeBonus(input.timeLeft) : base
}

/** 83 -> "1:23" */
export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds)
  const mins = Math.floor(clamped / 60)
  const secs = Math.floor(clamped % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/** "9.2s" style one-decimal seconds, used for pace readouts. */
export function formatSeconds(seconds: number): string {
  return `${Math.max(0, seconds).toFixed(1)}s`
}
