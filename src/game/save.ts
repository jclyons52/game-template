import type { SaveData, Settings } from './types'

export const SAVE_VERSION = 1
export const SAVE_KEY = 'game-template/save/v1'

export const DEFAULT_SETTINGS: Settings = {
  quality: 'high',
  sfx: true,
  sensitivity: 1,
}

export const DEFAULT_SAVE: SaveData = {
  version: SAVE_VERSION,
  bestScore: 0,
  runsPlayed: 0,
  settings: DEFAULT_SETTINGS,
}

/** The subset of the Web Storage API we need — lets tests pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function cloneDefault(): SaveData {
  return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SETTINGS } }
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

/**
 * Parse persisted state defensively.
 *
 * Saves live on the player's disk and survive every deploy, so anything can be
 * in there: older versions, half-written JSON, hand-edited cheats. Never trust
 * it — merge into defaults and clamp every number.
 */
export function parseSave(raw: string | null | undefined): SaveData {
  if (!raw) return cloneDefault()

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return cloneDefault()
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return cloneDefault()
  }

  const src = parsed as Partial<SaveData> & { settings?: Partial<Settings> }
  const settings: Partial<Settings> = src.settings ?? {}

  return {
    version: SAVE_VERSION,
    bestScore: Math.floor(clampNumber(src.bestScore, 0, Number.MAX_SAFE_INTEGER, 0)),
    runsPlayed: Math.floor(clampNumber(src.runsPlayed, 0, 1_000_000_000, 0)),
    settings: {
      quality: settings.quality === 'low' ? 'low' : 'high',
      sfx: settings.sfx !== false,
      sensitivity: clampNumber(settings.sensitivity, 0.25, 2.5, DEFAULT_SETTINGS.sensitivity),
    },
  }
}

/** In-memory fallback so the game still runs where storage is blocked. */
export function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  }
}

export function resolveStorage(): StorageLike {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probe = '__gt_probe__'
      window.localStorage.setItem(probe, '1')
      window.localStorage.removeItem(probe)
      return window.localStorage
    }
  } catch {
    // Private mode / cookies blocked — fall through.
  }
  return createMemoryStorage()
}

const storage = resolveStorage()

export function readSave(store: StorageLike = storage): SaveData {
  try {
    return parseSave(store.getItem(SAVE_KEY))
  } catch {
    return cloneDefault()
  }
}

export function writeSave(data: SaveData, store: StorageLike = storage): void {
  try {
    store.setItem(SAVE_KEY, JSON.stringify({ ...data, version: SAVE_VERSION }))
  } catch {
    // Quota or blocked storage: a lost save must never crash a run.
  }
}

export function clearSave(store: StorageLike = storage): void {
  try {
    store.removeItem(SAVE_KEY)
  } catch {
    // ignore
  }
}
