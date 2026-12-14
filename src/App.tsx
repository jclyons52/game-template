import { useEffect } from 'react'
import { GameCanvas } from './components/GameCanvas'
import { preloadModels } from './game/assets'
import { sfx } from './game/audio'
import { input } from './game/input'
import { useGameStore } from './game/store'
import { Overlay } from './ui/Overlay'

export default function App() {
  useEffect(() => {
    input.attach()
    preloadModels()
    sfx.enabled = useGameStore.getState().save.settings.sfx

    // Browsers only allow audio after a user gesture.
    const unlock = () => sfx.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })

    return () => {
      input.detach()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  return (
    <div className="app">
      <GameCanvas />
      <Overlay />
    </div>
  )
}
