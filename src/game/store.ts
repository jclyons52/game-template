import { create } from 'zustand'
import { CONFIG } from '../game.config'
import { assertTransition, canTransition } from './stateMachine'
import { readSave, writeSave } from './save'
import { crystalScore, runScore } from './scoring'
import { sfx } from './audio'
import { CRYSTALS } from './level'
import type { GamePhase, RunResult, SaveData, Settings } from './types'

/**
 * The single source of truth for anything React renders.
 *
 * Rules of thumb:
 * - per-frame simulation data (positions, velocities, camera) does NOT live
 *   here — see `playerState.ts` / `cameraState.ts`. Putting it in a store means
 *   a re-render every frame.
 * - everything the HUD/menus display does live here.
 */
export interface GameStore {
  phase: GamePhase
  score: number
  crystals: number
  totalCrystals: number
  /** Whole seconds left in the run. */
  timeLeft: number
  /** Seconds since the run started. */
  elapsed: number
  collected: boolean[]
  result: RunResult | null
  save: SaveData

  startRun: () => void
  pause: () => void
  resume: () => void
  togglePause: () => void
  quitToMenu: () => void
  collectCrystal: (index: number) => void
  penaliseFall: () => void
  tick: (dt: number) => void
  finish: (won: boolean) => void
  updateSettings: (patch: Partial<Settings>) => void
}

const initialSave = readSave()

/**
 * Time that has passed but has not been published to the store yet.
 *
 * `tick` accumulates here and only writes once 0.1 s is due, so the HUD paints
 * ~10x/second instead of 60x. It must be an accumulator rather than a simple
 * "is this a new bucket?" check: the clock has to advance by the *consumed* dt,
 * not by one frame, or it would never cross a bucket at high frame rates.
 */
let pendingClock = 0

export const useGameStore = create<GameStore>()((set, get) => ({
  phase: 'menu',
  score: 0,
  crystals: 0,
  totalCrystals: CRYSTALS.length,
  timeLeft: CONFIG.run.duration,
  elapsed: 0,
  collected: [],
  result: null,
  save: initialSave,

  startRun: () => {
    const { phase } = get()
    if (!canTransition(phase, 'playing')) return
    sfx.enabled = get().save.settings.sfx
    pendingClock = 0
    set({
      phase: assertTransition(phase, 'playing'),
      score: 0,
      crystals: 0,
      collected: [],
      timeLeft: CONFIG.run.duration,
      elapsed: 0,
      result: null,
    })
    sfx.play('ui')
  },

  pause: () => {
    const { phase } = get()
    if (!canTransition(phase, 'paused')) return
    set({ phase: assertTransition(phase, 'paused') })
    sfx.play('ui')
  },

  resume: () => {
    const { phase } = get()
    if (!canTransition(phase, 'playing')) return
    set({ phase: assertTransition(phase, 'playing') })
  },

  togglePause: () => {
    const { phase, pause, resume } = get()
    if (phase === 'playing') pause()
    else if (phase === 'paused') resume()
  },

  quitToMenu: () => {
    const { phase } = get()
    if (!canTransition(phase, 'menu')) return
    set({ phase: assertTransition(phase, 'menu'), result: null })
  },

  collectCrystal: (index) => {
    const { phase, collected, crystals, totalCrystals } = get()
    if (phase !== 'playing' || collected[index]) return

    const next = collected.slice()
    next[index] = true
    const count = crystals + 1

    set({ collected: next, crystals: count, score: crystalScore(count) })
    sfx.play('collect')

    if (count >= totalCrystals) get().finish(true)
  },

  penaliseFall: () => {
    const { phase, timeLeft } = get()
    if (phase !== 'playing') return
    const next = Math.max(0, timeLeft - CONFIG.run.fallPenalty)
    sfx.play('fail')
    set({ timeLeft: next })
    if (next <= 0) get().finish(false)
  },

  /**
   * Called once per frame while playing. Time is accumulated and published in
   * 0.1 s steps, so the HUD re-renders 10x/second instead of 60x — while the
   * clock itself stays exact.
   */
  tick: (dt) => {
    const { phase, timeLeft, elapsed } = get()
    if (phase !== 'playing') return

    pendingClock += dt
    if (pendingClock < 0.1 && timeLeft - pendingClock > 0) return

    const step = pendingClock
    pendingClock = 0

    const nextTime = Math.max(0, timeLeft - step)
    set({ timeLeft: nextTime, elapsed: elapsed + step })
    if (nextTime <= 0) get().finish(false)
  },

  finish: (won) => {
    const { phase, crystals, totalCrystals, timeLeft, save } = get()
    if (!canTransition(phase, won ? 'won' : 'over')) return

    const score = runScore({ crystals, timeLeft, won })
    const newBest = score > save.bestScore
    const nextSave: SaveData = {
      ...save,
      bestScore: Math.max(save.bestScore, score),
      runsPlayed: save.runsPlayed + 1,
    }
    writeSave(nextSave)

    set({
      phase: assertTransition(phase, won ? 'won' : 'over'),
      score,
      save: nextSave,
      result: { won, score, crystals, totalCrystals, timeLeft, bestScore: nextSave.bestScore, newBest },
    })
    sfx.play(won ? 'win' : 'fail')
  },

  updateSettings: (patch) => {
    const { save } = get()
    const nextSave: SaveData = { ...save, settings: { ...save.settings, ...patch } }
    sfx.enabled = nextSave.settings.sfx
    writeSave(nextSave)
    set({ save: nextSave })
  },
}))

/** Convenience selectors — keeps components from reaching into shape details. */
export const selectBestScore = (s: GameStore): number => s.save.bestScore
export const selectSettings = (s: GameStore): Settings => s.save.settings
export const selectPlaying = (s: GameStore): boolean => s.phase === 'playing'
