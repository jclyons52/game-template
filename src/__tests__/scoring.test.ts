import { describe, expect, it } from 'vitest'
import { CONFIG } from '../game.config'
import { approach, approachAngle, clamp, shortestAngle, smoothstep } from '../game/math'
import { crystalScore, formatTime, runScore, timeBonus } from '../game/scoring'

describe('scoring', () => {
  it('pays per crystal and ignores negative counts', () => {
    expect(crystalScore(0)).toBe(0)
    expect(crystalScore(3)).toBe(3 * CONFIG.run.crystalValue)
    expect(crystalScore(-4)).toBe(0)
  })

  it('only pays the time bonus on a win', () => {
    const crystals = 24
    const timeLeft = 42.9
    const won = runScore({ crystals, timeLeft, won: true })
    const lost = runScore({ crystals, timeLeft, won: false })
    expect(lost).toBe(crystalScore(crystals))
    expect(won).toBe(crystalScore(crystals) + timeBonus(timeLeft))
    expect(won - lost).toBe(42 * CONFIG.run.timeBonusPerSecond)
  })

  it('formats the clock', () => {
    expect(formatTime(0)).toBe('0:00')
    expect(formatTime(9.9)).toBe('0:09')
    expect(formatTime(83)).toBe('1:23')
    expect(formatTime(-3)).toBe('0:00')
  })
})

describe('math helpers', () => {
  it('clamps', () => {
    expect(clamp(5, 0, 1)).toBe(1)
    expect(clamp(-5, 0, 1)).toBe(0)
    expect(clamp(0.5, 0, 1)).toBe(0.5)
  })

  it('approaches the target at the same rate regardless of frame rate', () => {
    const rate = 8
    let fast = 0
    for (let i = 0; i < 120; i++) fast = approach(fast, 1, rate, 1 / 120)
    let slow = 0
    for (let i = 0; i < 30; i++) slow = approach(slow, 1, rate, 1 / 30)
    expect(fast).toBeCloseTo(slow, 5)
    expect(fast).toBeGreaterThan(0.99)
  })

  it('wraps angles and turns the short way', () => {
    expect(shortestAngle(Math.PI * 3)).toBeCloseTo(Math.PI, 6)
    const turned = approachAngle(0.1, -0.1, 20, 1 / 60)
    expect(turned).toBeLessThan(0.1)
    expect(turned).toBeGreaterThan(-0.1)
  })

  it('smoothstep is clamped and monotonic', () => {
    expect(smoothstep(0, 1, -1)).toBe(0)
    expect(smoothstep(0, 1, 2)).toBe(1)
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5, 6)
  })
})
