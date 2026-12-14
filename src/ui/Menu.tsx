import { CONFIG } from '../game.config'
import { useGameStore } from '../game/store'
import { SettingsPanel } from './SettingsPanel'

/** Title screen. First thing a new player sees, and the natural place for a logo. */
export function Menu() {
  const startRun = useGameStore((s) => s.startRun)
  const bestScore = useGameStore((s) => s.save.bestScore)
  const runsPlayed = useGameStore((s) => s.save.runsPlayed)
  const totalCrystals = useGameStore((s) => s.totalCrystals)

  return (
    <div className="screen screen--menu">
      <div className="panel">
        <p className="eyebrow">game-template · react three fiber + rapier</p>
        <h1 className="title">Crystal Temple</h1>
        <p className="subtitle">
          Collect {totalCrystals} crystals before the clock runs out. Jump, glide, and mind the void.
        </p>

        <button type="button" className="btn btn--primary" onClick={startRun} autoFocus>
          Start run
        </button>

        <div className="stats">
          <div>
            <span className="hud-label">Best</span>
            <span className="hud-value">{bestScore.toLocaleString()}</span>
          </div>
          <div>
            <span className="hud-label">Runs</span>
            <span className="hud-value">{runsPlayed}</span>
          </div>
          <div>
            <span className="hud-label">Timer</span>
            <span className="hud-value">{CONFIG.run.duration}s</span>
          </div>
        </div>

        <SettingsPanel />

        <p className="footnote">
          Drag to look · <kbd>Space</kbd> jump, hold to glide · <kbd>R</kbd> restart · <kbd>Esc</kbd> pause
        </p>
      </div>
    </div>
  )
}
