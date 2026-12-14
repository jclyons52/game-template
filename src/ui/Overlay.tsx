import { useGameStore } from '../game/store'
import { Hud } from './Hud'
import { Menu } from './Menu'
import { PauseScreen } from './PauseScreen'
import { ResultScreen } from './ResultScreen'
import { TouchControls } from './TouchControls'

/**
 * DOM UI layer, drawn over the canvas.
 *
 * One switch on `phase` — no routing, no modal library. The 3D scene is
 * untouched by any of this, which is why a menu can be open while the world
 * keeps rendering behind it.
 */
export function Overlay() {
  const phase = useGameStore((s) => s.phase)

  return (
    <div className="overlay">
      {phase === 'playing' ? <Hud /> : null}
      {phase === 'menu' ? <Menu /> : null}
      {phase === 'paused' ? <PauseScreen /> : null}
      {phase === 'over' || phase === 'won' ? <ResultScreen /> : null}
      <TouchControls />
    </div>
  )
}
