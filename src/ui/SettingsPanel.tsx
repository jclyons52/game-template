import type { Settings } from '../game/types'
import { useGameStore } from '../game/store'

/** Shared quality/sound/sensitivity controls, used by the menu and pause screens. */
export function SettingsPanel() {
  const settings = useGameStore((s) => s.save.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => updateSettings({ [key]: value } as Partial<Settings>)

  return (
    <div className="settings">
      <div className="setting-row">
        <span>Quality</span>
        <div className="segmented">
          {(['low', 'high'] as const).map((quality) => (
            <button
              key={quality}
              type="button"
              className={settings.quality === quality ? 'seg seg--on' : 'seg'}
              onClick={() => set('quality', quality)}
            >
              {quality}
            </button>
          ))}
        </div>
      </div>

      <div className="setting-row">
        <span>Sound</span>
        <div className="segmented">
          {[true, false].map((enabled) => (
            <button
              key={String(enabled)}
              type="button"
              className={settings.sfx === enabled ? 'seg seg--on' : 'seg'}
              onClick={() => set('sfx', enabled)}
            >
              {enabled ? 'on' : 'off'}
            </button>
          ))}
        </div>
      </div>

      <div className="setting-row">
        <label htmlFor="sensitivity">Look speed</label>
        <input
          id="sensitivity"
          type="range"
          min={0.4}
          max={2}
          step={0.05}
          value={settings.sensitivity}
          onChange={(event) => set('sensitivity', Number(event.target.value))}
        />
      </div>
    </div>
  )
}
