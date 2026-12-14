import { formatTime } from '../game/scoring'
import { useGameStore } from '../game/store'

/** Victory and defeat share a layout — only the copy and accent change. */
export function ResultScreen() {
  const result = useGameStore((s) => s.result)
  const startRun = useGameStore((s) => s.startRun)
  const quitToMenu = useGameStore((s) => s.quitToMenu)

  if (!result) return null

  return (
    <div className={`screen screen--result ${result.won ? 'is-win' : 'is-loss'}`}>
      <div className="panel panel--narrow">
        <p className="eyebrow">{result.won ? 'Temple cleared' : 'Out of time'}</p>
        <h2 className="title title--sm">{result.score.toLocaleString()}</h2>
        {result.newBest ? <p className="badge">New personal best</p> : null}

        <ul className="result-list">
          <li>
            <span>Crystals</span>
            <strong>
              {result.crystals} / {result.totalCrystals}
            </strong>
          </li>
          <li>
            <span>Time left</span>
            <strong>{formatTime(result.timeLeft)}</strong>
          </li>
          <li>
            <span>Best</span>
            <strong>{result.bestScore.toLocaleString()}</strong>
          </li>
        </ul>

        <button type="button" className="btn btn--primary" onClick={startRun} autoFocus>
          {result.won ? 'Run it again' : 'Try again'}
        </button>
        <button type="button" className="btn btn--ghost" onClick={quitToMenu}>
          Menu
        </button>
      </div>
    </div>
  )
}
