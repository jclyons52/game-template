import { describe, expect, it } from 'vitest'
import { actionForCode, InputController, keyboardVector } from '../game/input'

describe('key bindings', () => {
  it('maps physical codes to actions', () => {
    expect(actionForCode('Space')).toBe('jump')
    expect(actionForCode('ShiftLeft')).toBe('sprint')
    expect(actionForCode('Escape')).toBe('pause')
    expect(actionForCode('KeyR')).toBe('restart')
    expect(actionForCode('KeyZ')).toBeNull()
  })
})

describe('keyboardVector', () => {
  it('is zero with nothing held', () => {
    expect(keyboardVector(new Set())).toEqual({ x: 0, y: 0 })
  })

  it('treats W as forward (+y) and A as left (-x)', () => {
    expect(keyboardVector(new Set(['KeyW']))).toEqual({ x: 0, y: 1 })
    expect(keyboardVector(new Set(['KeyA']))).toEqual({ x: -1, y: 0 })
  })

  it('normalises diagonals so they are not faster', () => {
    const diagonal = keyboardVector(new Set(['KeyW', 'KeyD']))
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(1, 5)
  })

  it('supports arrow keys as aliases', () => {
    expect(keyboardVector(new Set(['ArrowUp']))).toEqual({ x: 0, y: 1 })
  })

  it('cancels opposing keys', () => {
    expect(keyboardVector(new Set(['KeyW', 'KeyS']))).toEqual({ x: 0, y: 0 })
  })
})

describe('InputController', () => {
  it('exposes touch movement and reverts to keys when released', () => {
    const controller = new InputController()
    controller.setTouchMove(0.5, -1)
    expect(controller.getMove()).toEqual({ x: 0.5, y: -1 })
    controller.setTouchMove(0, 0)
    expect(controller.getMove()).toEqual({ x: 0, y: 0 })
  })

  it('clamps touch input and consumes presses once', () => {
    const controller = new InputController()
    controller.setTouchMove(9, -9)
    const move = controller.getMove()
    expect(move.x).toBe(1)
    expect(move.y).toBe(-1)

    controller.pressAction('jump')
    expect(controller.held('jump')).toBe(true)
    expect(controller.consume('jump')).toBe(true)
    expect(controller.consume('jump')).toBe(false)

    controller.releaseAction('jump')
    expect(controller.held('jump')).toBe(false)
  })

  it('drops unconsumed edges at the end of a frame', () => {
    const controller = new InputController()
    controller.pressAction('pause')
    controller.endFrame()
    expect(controller.consume('pause')).toBe(false)
  })
})
