import { CONFIG } from '../game.config'
import { formatTime } from '../game/scoring'
import { useGameStore } from '../game/store'

/** In-run HUD. Reads only quantised store values, so it repaints ~10x/second. */
export function Hud() {
  const timeLeft = useGameStore((s) => s.timeLeft)
  const crystals = useGameStore((s) => s.crystals)
  const total = useGameStore((s) => s.totalCrystals)
  const score = useGameStore((s) => s.score)
  const pause = useGameStore((s) => s.pause)

  const ratio = Math.max(0, Math.min(1, timeLeft / CONFIG.run.duration))
  const critical = timeLeft <= 15

  return (
    <div className="hud">
      <div className="hud-top">
        <div className={`hud-timer ${critical ? 'hud-timer--critical' : ''}`}>
          <span className="hud-label">TIME</span>
          <span className="hud-value">{formatTime(timeLeft)}</span>
          <div className="hud-bar">
            <div className="hud-bar-fill" style={{ width: `${ratio * 100}%` }} />
          </div>
        </div>

        <div className="hud-crystals">
          <span className="hud-label">CRYSTALS</span>
          <span className="hud-value">
            {crystals}
            <span className="hud-dim"> / {total}</span>
          </span>
        </div>

        <div className="hud-score">
          <span className="hud-label">SCORE</span>
          <span className="hud-value">{score.toLocaleString()}</span>
          <button type="button" className="icon-btn" onClick={pause} aria-label="Pause">
            II
          </button>
        </div>
      </div>

      <div className="hud-hint">
        <kbd>WASD</kbd> move · <kbd>Space</kbd> jump · hold <kbd>Space</kbd> to glide ·{' '}
        <kbd>Shift</kbd> sprint · drag to look
      </div>
    </div>
  )
}
