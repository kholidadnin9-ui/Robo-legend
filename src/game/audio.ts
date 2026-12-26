import { defaultOptions, type Options } from './profile'

export type Sound = 'ui' | 'start' | 'hit' | 'laser' | 'blast' | 'skill' | 'ult' | 'buy' | 'level' | 'death' | 'heal' | 'win' | 'loss'

class ArenaAudio {
  private ctx?: AudioContext
  private fx?: GainNode
  private music?: GainNode
  private options = defaultOptions
  private step = 0
  private interval = 0
  private lastHit = 0
  battle = false

  configure(options: Options) {
    this.options = options
    if (!this.ctx || !this.fx || !this.music) return
    const t = this.ctx.currentTime
    this.fx.gain.setTargetAtTime(options.muted ? 0 : options.effects / 100, t, .025)
    this.music.gain.setTargetAtTime(options.muted ? 0 : options.music / 100, t, .08)
  }

  unlock() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      this.fx = ctx.createGain()
      this.music = ctx.createGain()
      this.music.connect(ctx.destination)
      this.fx.connect(ctx.destination)
      this.configure(this.options)
      this.interval = window.setInterval(() => this.beat(), 156)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined)
  }

  suspend() {
    if (this.ctx?.state === 'running') void this.ctx.suspend()
  }

  close() {
    window.clearInterval(this.interval)
    if (this.ctx) void this.ctx.close()
    this.ctx = undefined
  }

  private tone(hz: number, end: number, duration: number, volume: number, type: OscillatorType,
    delay = 0, music = false, rise = .009) {
    const ctx = this.ctx
    const dest = music ? this.music : this.fx
    if (!ctx || !dest || ctx.state !== 'running') return
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    env.gain.setValueAtTime(.0001, t)
    env.gain.exponentialRampToValueAtTime(volume, t + rise)
    env.gain.exponentialRampToValueAtTime(.0001, t + duration)
    osc.connect(env).connect(dest)
    osc.start(t)
    osc.stop(t + duration + .02)
  }

  // Four bars of synth bass, shifting pads and a sequence that opens up in battle.
  private beat() {
    if (this.options.muted || !this.options.music || document.hidden) return
    const i = this.step++ % 128
    const base = [55, 43.654, 65.406, 48.999][Math.floor(i / 32)]
    if (!(i % 16)) {
      for (const n of [2, 3, 4, 6]) this.tone(base * n, base * n * 1.006, 3.7, .072, 'sine', 0, true, .55)
    }
    if (!(i % 4)) {
      this.tone(base, base, .76, .24, 'triangle', 0, true)
      if (this.battle) this.tone(139, 33, .32, .35, 'sine', 0, true)
    }
    if (i % (this.battle ? 2 : 4) === 0) {
      const p = base * [4, 8, 6, 12, 9, 6, 8, 12, 4, 6, 12, 8, 9, 12, 6, 8][(i >> 1) % 16]
      this.tone(p, p * .999, .66, .085, 'triangle', 0, true)
      this.tone(p, p, .8, .035, 'sine', .465, true)
    }
  }

  play(sound: Sound) {
    if (!this.ctx || this.options.muted || !this.options.effects) return
    const tone = this.tone.bind(this)
    if (sound === 'ui') {
      tone(550, 720, .1, .1, 'sine')
      tone(1280, 940, .08, .05, 'triangle', .035)
    } else if (sound === 'laser') {
      tone(1580, 108, .22, .15, 'triangle')
      tone(255, 66, .16, .07, 'sawtooth')
    } else if (sound === 'hit' || sound === 'blast' || sound === 'death') {
      if (sound === 'hit' && this.ctx.currentTime - this.lastHit < .085) return
      this.lastHit = this.ctx.currentTime
      const d = sound === 'hit' ? .15 : sound === 'blast' ? .43 : .9
      tone(172, 29, d, .43, 'sine')
      tone(330, 28, d, .085, 'sawtooth')
      tone(1600, 84, d * .43, .095, 'triangle')
    } else if (sound === 'skill' || sound === 'ult') {
      const d = sound === 'skill' ? .45 : 1
      tone(170, 1720, d * .62, .14, 'triangle')
      tone(745, 57, d, .09, 'sawtooth', .07)
      tone(230, 30, d, .45, 'sine', .12)
      if (sound === 'ult') tone(880, 32, .97, .12, 'square', .24)
    } else {
      const seq = {
        start: [220, 330, 440, 660], buy: [659, 988], heal: [330, 494, 660], level: [523, 784, 1046],
        win: [262, 392, 523, 659, 784, 1046], loss: [392, 311, 262, 196, 156],
      }[sound]
      const long = sound === 'win' || sound === 'loss'
      seq.forEach((p, i) => tone(p, p, long ? 1.4 : .44, .21, 'triangle', i * (long ? .19 : .085)))
    }
  }
}

export const audio = new ArenaAudio()