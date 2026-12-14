import { describe, expect, it } from 'vitest'
import { CONFIG } from '../game.config'
import { coversXZ, CRYSTALS, MOVING_PLATFORMS, PLATFORMS, platformTop, SPAWN } from '../game/level'

/** Every pickup must sit above a surface a player can actually stand on. */
describe('level data', () => {
  it('has unique platform ids', () => {
    const ids = PLATFORMS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('spawns the player above the hub', () => {
    const hub = PLATFORMS.find((p) => p.id === 'hub')
    expect(hub).toBeDefined()
    if (!hub) return
    expect(SPAWN[1]).toBeGreaterThan(platformTop(hub))
    expect(coversXZ(hub, SPAWN[0], SPAWN[2])).toBe(true)
  })

  it('leaves headroom above the spawn point', () => {
    const hub = PLATFORMS.find((p) => p.id === 'hub')
    const groundY = hub ? platformTop(hub) : 0
    // Anything whose underside dips into the first 2.2 m above the floor and
    // overlaps the spawn column would clip the player's head on step one.
    const overhangs = PLATFORMS.filter((platform) => {
      if (platform.id === 'hub') return false
      const underside = platform.position[1] - platform.size[1] / 2
      return coversXZ(platform, SPAWN[0], SPAWN[2], 0.4) && underside < groundY + 2.2
    })
    expect(overhangs.map((p) => p.id)).toEqual([])
  })

  it('places every crystal between 0.8m and 3.2m above a platform', () => {
    const orphans = CRYSTALS.filter(([x, y, z]) => {
      return !PLATFORMS.some((platform) => {
        const aboveSurface = y - platformTop(platform)
        return aboveSurface >= 0.8 && aboveSurface <= 3.2 && coversXZ(platform, x, z, 1.2)
      })
    })
    expect(orphans).toEqual([])
  })

  it('keeps crystal heights reachable from their platform', () => {
    // Jump apex is v^2 / 2g; a crystal higher than that can never be touched.
    const jumpApex = (CONFIG.player.jumpSpeed ** 2) / (2 * Math.abs(CONFIG.world.gravity))
    expect(jumpApex).toBeGreaterThan(1.5)

    for (const [x, y, z] of CRYSTALS) {
      const platform = PLATFORMS.filter((p) => coversXZ(p, x, z, 1.2) && platformTop(p) <= y).sort(
        (a, b) => platformTop(b) - platformTop(a),
      )[0]
      expect(platform, `crystal at ${x},${y},${z} has no platform under it`).toBeDefined()
      if (!platform) continue
      expect(y - platformTop(platform)).toBeLessThan(jumpApex + CONFIG.player.radius + 0.4)
    }
  })

  it('has enough crystals for a full run but not an absurd amount', () => {
    expect(CRYSTALS.length).toBeGreaterThanOrEqual(20)
    expect(CRYSTALS.length).toBeLessThanOrEqual(40)
  })

  it('keeps gap jumps within reach at walking speed', () => {
    // Horizontal reach = speed * airtime, with ~25% margin for bad timing.
    const airTime = (2 * CONFIG.player.jumpSpeed) / Math.abs(CONFIG.world.gravity)
    const reach = CONFIG.player.moveSpeed * airTime * 0.75

    for (const platform of PLATFORMS) {
      if (platform.id === 'hub') continue
      const connected = PLATFORMS.some((other) => {
        if (other.id === platform.id) return false
        const dx = Math.max(0, Math.abs(other.position[0] - platform.position[0]) - (other.size[0] + platform.size[0]) / 2)
        const dz = Math.max(0, Math.abs(other.position[2] - platform.position[2]) - (other.size[2] + platform.size[2]) / 2)
        const rise = platformTop(platform) - platformTop(other)
        return Math.hypot(dx, dz) <= reach && rise <= 1.45
      })
      expect(connected, `platform ${platform.id} is unreachable from anything else`).toBe(true)
    }
  })

  it('defines moving platforms that actually move', () => {
    for (const moving of MOVING_PLATFORMS) {
      expect(moving.period).toBeGreaterThan(1)
      expect(moving.from).not.toEqual(moving.to)
    }
  })
})
