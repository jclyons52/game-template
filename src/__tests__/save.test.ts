import { describe, expect, it } from 'vitest'
import { DEFAULT_SAVE, parseSave, SAVE_KEY, SAVE_VERSION, type StorageLike, readSave, writeSave } from '../game/save'

function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value
    },
    removeItem: (key) => {
      delete data[key]
    },
  }
}

describe('save parsing', () => {
  it('returns defaults for empty, corrupt or non-object payloads', () => {
    for (const raw of [null, '', '{', 'null', '[]', '"nope"', '42']) {
      expect(parseSave(raw)).toEqual(DEFAULT_SAVE)
    }
  })

  it('clamps absurd or hostile values instead of trusting them', () => {
    const parsed = parseSave(
      JSON.stringify({
        version: 99,
        bestScore: -5000,
        runsPlayed: 12.7,
        settings: { quality: 'ultra', sfx: 'yes', sensitivity: 1e9 },
      }),
    )
    expect(parsed.version).toBe(SAVE_VERSION)
    expect(parsed.bestScore).toBe(0)
    expect(parsed.runsPlayed).toBe(12)
    expect(parsed.settings.quality).toBe('high')
    expect(parsed.settings.sfx).toBe(true)
    expect(parsed.settings.sensitivity).toBe(2.5)
  })

  it('keeps NaN and Infinity out of the save', () => {
    const parsed = parseSave('{"bestScore": null, "runsPlayed": "many"}')
    expect(Number.isFinite(parsed.bestScore)).toBe(true)
    expect(Number.isFinite(parsed.runsPlayed)).toBe(true)
    expect(parsed.bestScore).toBe(0)
    expect(parsed.runsPlayed).toBe(0)
  })

  it('round-trips through storage', () => {
    const storage = fakeStorage()
    const save = { ...DEFAULT_SAVE, bestScore: 4200, runsPlayed: 7, settings: { ...DEFAULT_SAVE.settings, quality: 'low' as const } }
    writeSave(save, storage)
    expect(readSave(storage)).toEqual(save)
    expect(JSON.parse(storage.data[SAVE_KEY]).bestScore).toBe(4200)
  })

  it('survives a storage that throws', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readSave(broken)).toEqual(DEFAULT_SAVE)
    expect(() => writeSave(DEFAULT_SAVE, broken)).not.toThrow()
  })
})
