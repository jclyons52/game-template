import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// No StrictMode on purpose: it double-invokes effects in development, and
// physics worlds, GPU contexts and audio graphs each pay for that with
// duplicated bodies, contexts and oscillators. Re-enable it if you only write
// pure components.

const container = document.getElementById('root')
if (!container) throw new Error('#root missing from index.html')

createRoot(container).render(<App />)

// Dev-only debug handle: lets you poke the simulation from the console (or from
// an automated check) without adding UI. Never exposed in production builds.
if (import.meta.env.DEV) {
  void Promise.all([
    import('./game/store'),
    import('./game/playerState'),
    import('./game/cameraState'),
    import('./game/level'),
    import('./game/input'),
  ]).then(([store, playerState, cameraState, level, input]) => {
    Object.assign(window, {
      __game: {
        store: store.useGameStore,
        getState: store.useGameStore.getState,
        playerPos: playerState.playerPos,
        playerState: playerState.playerState,
        cameraState: cameraState.cameraState,
        level,
        input: input.input,
      },
    })
  })
}
