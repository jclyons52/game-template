import { beforeEach, describe, expect, it } from 'vitest'
import { CONFIG } from '../game.config'
import { CRYSTALS } from '../game/level'
import { useGameStore } from '../game/store'
import { DEFAULT_SAVE } from '../game/save'

const TOTAL = CRYSTALS.length

beforeEach(() => {
  useGameStore.setState({
    phase: 'menu',
    score: 0,
    crystals: 0,
    totalCrystals: TOTAL,
    timeLeft: CONFIG.run.duration,
    elapsed: 0,
    collected: [],
    result: null,
    save: { ...DEFAULT_SAVE, settings: { ...DEFAULT_SAVE.settings } },
  })
})

describe('run lifecycle', () => {
  it('only starts from a phase that allows it', () => {
    const store = useGameStore.getState()
    store.startRun()
    expect(useGameStore.getState().phase).toBe('playing')

    // Already playing: startRun is a no-op rather than a reset mid-run.
    useGameStore.setState({ crystals: 5 })
    useGameStore.getState().startRun()
    expect(useGameStore.getState().crystals).toBe(5)
  })

  it('collects a crystal once and scores it', () => {
    useGameStore.getState().startRun()
    useGameStore.getState().collectCrystal(3)
    useGameStore.getState().collectCrystal(3)

    const state = useGameStore.getState()
    expect(state.crystals).toBe(1)
    expect(state.score).toBe(CONFIG.run.crystalValue)
    expect(state.collected[3]).toBe(true)
  })

  it('ignores pickups while paused or in the menu', () => {
    useGameStore.getState().collectCrystal(0)
    expect(useGameStore.getState().crystals).toBe(0)

    useGameStore.getState().startRun()
    useGameStore.getState().pause()
    useGameStore.getState().collectCrystal(0)
    expect(useGameStore.getState().crystals).toBe(0)
  })

  it('wins when every crystal is collected and pays the time bonus', () => {
    useGameStore.getState().startRun()
    useGameStore.setState({ timeLeft: 30 })
    for (let i = 0; i < TOTAL; i++) useGameStore.getState().collectCrystal(i)

    const state = useGameStore.getState()
    expect(state.phase).toBe('won')
    expect(state.result?.won).toBe(true)
    expect(state.score).toBe(TOTAL * CONFIG.run.crystalValue + 30 * CONFIG.run.timeBonusPerSecond)
    expect(state.save.runsPlayed).toBe(1)
  })

  it('counts the clock down and ends the run at zero', () => {
    useGameStore.getState().startRun()
    useGameStore.setState({ timeLeft: 0.5 })
    useGameStore.getState().tick(0.6)

    const state = useGameStore.getState()
    expect(state.phase).toBe('over')
    expect(state.timeLeft).toBe(0)
    expect(state.result?.won).toBe(false)
  })

  it('quantises the clock so the HUD does not re-render every frame', () => {
    useGameStore.getState().startRun()
    const start = useGameStore.getState().timeLeft
    useGameStore.getState().tick(1 / 60)
    // A 16 ms step stays inside the same 0.1s bucket.
    expect(useGameStore.getState().timeLeft).toBe(start)
    useGameStore.getState().tick(0.2)
    expect(useGameStore.getState().timeLeft).toBeLessThan(start)
  })

  it('still loses the full amount of time at high frame rates', () => {
    useGameStore.getState().startRun()
    const start = useGameStore.getState().timeLeft
    // 60 frames at 60 fps is one second, however it is batched.
    for (let i = 0; i < 60; i++) useGameStore.getState().tick(1 / 60)
    const lost = start - useGameStore.getState().timeLeft
    expect(lost).toBeGreaterThan(0.9)
    expect(lost).toBeLessThan(1.1)
  })

  it('charges a fall penalty but never below zero', () => {
    useGameStore.getState().startRun()
    useGameStore.setState({ timeLeft: 2 })

    useGameStore.getState().penaliseFall()
    expect(useGameStore.getState().timeLeft).toBe(0)
    expect(useGameStore.getState().phase).toBe('over')
  })

  it('records a best score and survives a return to the menu', () => {
    useGameStore.getState().startRun()
    useGameStore.getState().collectCrystal(0)
    useGameStore.getState().finish(false)
    expect(useGameStore.getState().save.bestScore).toBe(CONFIG.run.crystalValue)

    useGameStore.getState().quitToMenu()
    expect(useGameStore.getState().phase).toBe('menu')
    expect(useGameStore.getState().result).toBeNull()
  })

  it('persists settings changes', () => {
    useGameStore.getState().updateSettings({ quality: 'low', sfx: false })
    const settings = useGameStore.getState().save.settings
    expect(settings.quality).toBe('low')
    expect(settings.sfx).toBe(false)
  })
})
