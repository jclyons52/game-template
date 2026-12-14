import { describe, expect, it } from 'vitest'
import { assertTransition, canTransition, IllegalTransitionError, TRANSITIONS } from '../game/stateMachine'
import type { GamePhase } from '../game/types'

const PHASES: GamePhase[] = ['menu', 'playing', 'paused', 'over', 'won']

describe('state machine', () => {
  it('starts every run from the menu', () => {
    expect(canTransition('menu', 'playing')).toBe(true)
    expect(canTransition('menu', 'paused')).toBe(false)
    expect(canTransition('menu', 'won')).toBe(false)
  })

  it('pauses only while playing and resumes only while paused', () => {
    expect(canTransition('playing', 'paused')).toBe(true)
    expect(canTransition('paused', 'playing')).toBe(true)
    expect(canTransition('paused', 'won')).toBe(false)
    expect(canTransition('over', 'paused')).toBe(false)
  })

  it('cannot flip a finished run straight to the other outcome', () => {
    expect(canTransition('over', 'won')).toBe(false)
    expect(canTransition('won', 'over')).toBe(false)
  })

  it('lets a finished run restart or return to the menu', () => {
    expect(TRANSITIONS.over).toEqual(['playing', 'menu'])
    expect(TRANSITIONS.won).toEqual(['playing', 'menu'])
  })

  it('has a transition list for every phase and never self-transitions', () => {
    for (const phase of PHASES) {
      expect(TRANSITIONS[phase]).toBeDefined()
      expect(TRANSITIONS[phase]).not.toContain(phase)
    }
  })

  it('throws on illegal transitions and returns legal ones', () => {
    expect(() => assertTransition('menu', 'over')).toThrow(IllegalTransitionError)
    expect(assertTransition('playing', 'won')).toBe('won')
  })
})
