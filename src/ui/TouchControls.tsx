import { useEffect, useRef, useState } from 'react'
import { input } from '../game/input'
import { useGameStore } from '../game/store'

const KNOB_RANGE = 46

/**
 * On-screen controls for touch devices.
 *
 * They talk to the same `InputController` the keyboard does, so gameplay code
 * has no idea which one is in use. Only rendered when a coarse pointer is
 * detected — a laptop with a touchscreen keeps its keyboard hints.
 */
export function TouchControls() {
  const phase = useGameStore((s) => s.phase)
  const [isTouch, setIsTouch] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(pointer: coarse)')
    const onChange = (event: MediaQueryListEvent) => setIsTouch(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  if (!isTouch || phase !== 'playing') return null

  return (
    <div className="touch">
      <Joystick />
      <div className="touch-actions">
        <HoldButton action="sprint" label="RUN" />
        <HoldButton action="jump" label="JUMP" primary />
      </div>
    </div>
  )
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const pointerId = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  const update = (clientX: number, clientY: number) => {
    const element = base.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    let dx = clientX - centerX
    let dy = clientY - centerY
    const distance = Math.hypot(dx, dy)
    const limit = KNOB_RANGE
    if (distance > limit) {
      dx = (dx / distance) * limit
      dy = (dy / distance) * limit
    }
    setKnob({ x: dx, y: dy })
    // Screen Y is inverted relative to "forward".
    input.setTouchMove(dx / limit, -dy / limit)
  }

  const release = () => {
    pointerId.current = null
    setKnob({ x: 0, y: 0 })
    input.setTouchMove(0, 0)
  }

  return (
    <div
      ref={base}
      className="joystick"
      onPointerDown={(event) => {
        pointerId.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        update(event.clientX, event.clientY)
      }}
      onPointerMove={(event) => {
        if (pointerId.current !== event.pointerId) return
        update(event.clientX, event.clientY)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      role="presentation"
    >
      <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}

function HoldButton({ action, label, primary }: { action: 'jump' | 'sprint'; label: string; primary?: boolean }) {
  return (
    <button
      type="button"
      className={`touch-btn ${primary ? 'touch-btn--primary' : ''}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        input.pressAction(action)
      }}
      onPointerUp={() => input.releaseAction(action)}
      onPointerCancel={() => input.releaseAction(action)}
      onPointerLeave={() => input.releaseAction(action)}
    >
      {label}
    </button>
  )
}
