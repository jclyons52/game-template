import type { Vec2 } from './types'

/**
 * Semantic actions. Gameplay code asks for `jump`, never for `Space` — that is
 * what makes rebinding, touch controls and gamepads cheap to add later.
 */
export type Action = 'jump' | 'glide' | 'sprint' | 'pause' | 'restart'

/** Physical key code -> action. `KeyboardEvent.code`, not `key` (layout-safe). */
export const KEY_MAP: Readonly<Record<string, Action>> = {
  Space: 'jump',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Escape: 'pause',
  KeyP: 'pause',
  KeyR: 'restart',
  Enter: 'restart',
}

const FORWARD_CODES = new Set(['KeyW', 'ArrowUp'])
const BACK_CODES = new Set(['KeyS', 'ArrowDown'])
const LEFT_CODES = new Set(['KeyA', 'ArrowLeft'])
const RIGHT_CODES = new Set(['KeyD', 'ArrowRight'])

/** Map a raw key code to an action (or null). Pure — unit tested. */
export function actionForCode(code: string): Action | null {
  return KEY_MAP[code] ?? null
}

/**
 * Build a movement vector from the set of held key codes.
 * +y is "forward" (away from the camera), +x is "right". Normalised so
 * diagonals are not faster.
 */
export function keyboardVector(codes: ReadonlySet<string>): Vec2 {
  let x = 0
  let y = 0
  for (const code of codes) {
    if (FORWARD_CODES.has(code)) y += 1
    else if (BACK_CODES.has(code)) y -= 1
    else if (LEFT_CODES.has(code)) x -= 1
    else if (RIGHT_CODES.has(code)) x += 1
  }
  const length = Math.hypot(x, y)
  if (length > 1) {
    x /= length
    y /= length
  }
  return { x, y }
}

/**
 * One controller for every input source: keyboard, on-screen buttons and (if
 * you add one) gamepad. Components read state, never DOM events.
 *
 * `consume(action)` is edge-triggered (true once per press) — use it for jumps.
 * `held(action)` is level-triggered — use it for gliding and sprinting.
 */
export class InputController {
  private codes = new Set<string>()
  private heldActions = new Set<Action>()
  private pendingActions = new Set<Action>()
  private touchHeld = new Set<Action>()
  private touchMove: Vec2 = { x: 0, y: 0 }
  private cleanups: Array<() => void> = []
  private move: Vec2 = { x: 0, y: 0 }

  /** Attach keyboard listeners. Safe to call once from a React effect. */
  attach(target: Window | null = typeof window === 'undefined' ? null : window): void {
    if (!target || this.cleanups.length > 0) return

    const onKeyDown = (event: KeyboardEvent) => {
      // Let the browser keep its own shortcuts (reload, devtools, tab).
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === 'Space') event.preventDefault()

      if (!event.repeat) {
        this.codes.add(event.code)
        const action = actionForCode(event.code)
        if (action) this.pendingActions.add(action)
        this.recomputeHeld()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      this.codes.delete(event.code)
      this.recomputeHeld()
    }
    const onBlur = () => this.reset()

    target.addEventListener('keydown', onKeyDown)
    target.addEventListener('keyup', onKeyUp)
    target.addEventListener('blur', onBlur)
    this.cleanups.push(() => {
      target.removeEventListener('keydown', onKeyDown)
      target.removeEventListener('keyup', onKeyUp)
      target.removeEventListener('blur', onBlur)
    })
  }

  detach(): void {
    for (const cleanup of this.cleanups) cleanup()
    this.cleanups = []
    this.reset()
  }

  private recomputeHeld(): void {
    this.heldActions.clear()
    for (const code of this.codes) {
      const action = actionForCode(code)
      if (action) this.heldActions.add(action)
    }
  }

  /** Clear everything (window blur, scene teardown). */
  reset(): void {
    this.codes.clear()
    this.heldActions.clear()
    this.pendingActions.clear()
    this.touchHeld.clear()
    this.touchMove.x = 0
    this.touchMove.y = 0
  }

  /** True while the action is down (keyboard or touch). */
  held(action: Action): boolean {
    return this.heldActions.has(action) || this.touchHeld.has(action)
  }

  /** True exactly once per press. */
  consume(action: Action): boolean {
    if (!this.pendingActions.has(action)) return false
    this.pendingActions.delete(action)
    return true
  }

  /** Drop edges that no system consumed this frame. */
  endFrame(): void {
    this.pendingActions.clear()
  }

  /** On-screen joystick / D-pad feed, values in [-1, 1]. */
  setTouchMove(x: number, y: number): void {
    this.touchMove.x = Math.max(-1, Math.min(1, x))
    this.touchMove.y = Math.max(-1, Math.min(1, y))
  }

  pressAction(action: Action): void {
    if (this.touchHeld.has(action)) return
    this.touchHeld.add(action)
    this.pendingActions.add(action)
  }

  releaseAction(action: Action): void {
    this.touchHeld.delete(action)
  }

  /**
   * Current movement input, touch taking priority over keyboard.
   * Returns a reused object — do not stash the reference.
   */
  getMove(): Vec2 {
    if (this.touchMove.x !== 0 || this.touchMove.y !== 0) {
      this.move.x = this.touchMove.x
      this.move.y = this.touchMove.y
    } else {
      const keyboard = keyboardVector(this.codes)
      this.move.x = keyboard.x
      this.move.y = keyboard.y
    }
    return this.move
  }
}

/** Shared singleton — the game has exactly one player. */
export const input = new InputController()
