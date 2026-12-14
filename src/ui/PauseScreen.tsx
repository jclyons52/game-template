import { useGameStore } from '../game/store'
import { SettingsPanel } from './SettingsPanel'

export function PauseScreen() {
  const resume = useGameStore((s) => s.resume)
  const startRun = useGameStore((s) => s.startRun)
  const quitToMenu = useGameStore((s) => s.quitToMenu)

  return (
    <div className="screen">
      <div className="panel panel--narrow">
        <h2 className="title title--sm">Paused</h2>
        <button type="button" className="btn btn--primary" onClick={resume} autoFocus>
          Resume
        </button>
        <button type="button" className="btn" onClick={startRun}>
          Restart run
        </button>
        <button type="button" className="btn btn--ghost" onClick={quitToMenu}>
          Quit to menu
        </button>
        <SettingsPanel />
      </div>
    </div>
  )
}
