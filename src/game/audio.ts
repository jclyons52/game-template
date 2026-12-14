/**
 * Tiny synthesised sound-effect engine.
 *
 * No audio files: every sound is an oscillator envelope, so the template stays
 * dependency-free and boots instantly. Swap `play()` for Howler or a decoded
 * AudioBuffer when you want real samples.
 */

export type SoundName = 'jump' | 'glide' | 'collect' | 'land' | 'win' | 'fail' | 'ui'

interface Tone {
  type: OscillatorType
  /** Offset within the effect, in seconds. */
  at: number
  duration: number
  /** Start and end frequency, glided. */
  from: number
  to: number
  gain: number
}

const SOUNDS: Record<SoundName, Tone[]> = {
  jump: [{ type: 'triangle', at: 0, duration: 0.16, from: 320, to: 620, gain: 0.16 }],
  glide: [{ type: 'sine', at: 0, duration: 0.28, from: 700, to: 420, gain: 0.07 }],
  collect: [
    { type: 'sine', at: 0, duration: 0.1, from: 880, to: 1180, gain: 0.14 },
    { type: 'triangle', at: 0.05, duration: 0.14, from: 1320, to: 1760, gain: 0.08 },
  ],
  land: [{ type: 'triangle', at: 0, duration: 0.12, from: 180, to: 90, gain: 0.12 }],
  win: [
    { type: 'triangle', at: 0, duration: 0.14, from: 523, to: 523, gain: 0.14 },
    { type: 'triangle', at: 0.13, duration: 0.14, from: 659, to: 659, gain: 0.14 },
    { type: 'triangle', at: 0.26, duration: 0.3, from: 784, to: 1046, gain: 0.16 },
  ],
  fail: [
    { type: 'sawtooth', at: 0, duration: 0.18, from: 240, to: 180, gain: 0.1 },
    { type: 'sawtooth', at: 0.16, duration: 0.34, from: 160, to: 70, gain: 0.12 },
  ],
  ui: [{ type: 'square', at: 0, duration: 0.06, from: 620, to: 760, gain: 0.05 }],
}

type AudioContextCtor = typeof AudioContext

export class Sfx {
  enabled = true
  private ctx: AudioContext | null = null
  private master: GainNode | null = null

  /** Call from a user gesture — browsers refuse to start audio otherwise. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    if (typeof window === 'undefined') return
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
    if (!Ctor) return

    this.ctx = new Ctor()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.7
    this.master.connect(this.ctx.destination)
  }

  play(name: SoundName): void {
    if (!this.enabled) return
    this.unlock()
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return

    const now = ctx.currentTime
    for (const tone of SOUNDS[name]) {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const start = now + tone.at
      const end = start + tone.duration

      osc.type = tone.type
      osc.frequency.setValueAtTime(tone.from, start)
      if (tone.to !== tone.from) osc.frequency.exponentialRampToValueAtTime(tone.to, end)

      // Short attack, exponential tail — reads as a "blip" rather than a click.
      env.gain.setValueAtTime(0.0001, start)
      env.gain.exponentialRampToValueAtTime(tone.gain, start + 0.012)
      env.gain.exponentialRampToValueAtTime(0.0001, end)

      osc.connect(env)
      env.connect(master)
      osc.start(start)
      osc.stop(end + 0.02)
    }
  }
}

export const sfx = new Sfx()
