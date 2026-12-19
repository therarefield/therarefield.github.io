import type { TierId } from '../game/types.ts'
import { CHIMES } from './chimes.ts'

/**
 * Every sound in the game, made from noise and sine waves. Works on any audio
 * context, so levels can be checked by rendering offline.
 */
export class Synth {
  private readonly ctx: BaseAudioContext
  private readonly out: GainNode
  private readonly echo: ConvolverNode
  private readonly noise: AudioBuffer
  private readonly windGain: GainNode
  private readonly windTone: BiquadFilterNode

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 12
    limiter.connect(ctx.destination)
    this.out = ctx.createGain()
    this.out.gain.value = 1.3
    this.out.connect(limiter)

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

    // An airy room: two seconds of fading noise.
    const tail = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = tail.getChannelData(c)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
    }
    this.echo = ctx.createConvolver()
    this.echo.buffer = tail
    const wet = ctx.createGain()
    wet.gain.value = 0.35
    this.echo.connect(wet).connect(this.out)

    // Wind runs all the time; altitude sets how much of it is heard.
    this.windGain = ctx.createGain()
    this.windGain.gain.value = 0
    this.windTone = ctx.createBiquadFilter()
    this.windTone.type = 'bandpass'
    this.windTone.Q.value = 0.7
    const gusts = ctx.createOscillator()
    const gustDepth = ctx.createGain()
    gusts.frequency.value = 0.13
    gustDepth.gain.value = 110
    gusts.connect(gustDepth).connect(this.windTone.frequency)
    gusts.start()
    this.hiss(0, Infinity).connect(this.windTone).connect(this.windGain).connect(this.out)
  }

  private hiss(at: number, seconds: number): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    source.start(at, Math.random() * 2)
    if (seconds !== Infinity) source.stop(at + seconds)
    return source
  }

  /** A gain that swells to `peak` and fades to silence. */
  private swell(at: number, rise: number, hold: number, fall: number, peak: number): GainNode {
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + rise)
    g.gain.setValueAtTime(peak, at + rise + hold)
    g.gain.exponentialRampToValueAtTime(0.0001, at + rise + hold + fall)
    return g
  }

  private tone(freq: number, at: number, length: number, peak: number, type: OscillatorType = 'sine', bend = 1): void {
    const osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, at)
    if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(freq * bend, at + length)
    const g = this.swell(at, 0.008, 0, length, peak)
    osc.connect(g)
    g.connect(this.out)
    g.connect(this.echo)
    osc.start(at)
    osc.stop(at + length + 0.05)
  }

  /** Full and low in the meadow, thin and high near space, then nothing. */
  wind(altitude: number): void {
    const air = Math.max(0, 1 - altitude / 100_000)
    const now = this.ctx.currentTime
    this.windGain.gain.setTargetAtTime(0.11 * air ** 1.5, now, 0.5)
    this.windTone.frequency.setTargetAtTime(380 + (1 - air) * 1500, now, 0.5)
  }

  suspense(): void {
    const t = this.ctx.currentTime
    this.tone(146.8, t, 0.4, 0.1, 'triangle', 1.12)
    for (const i of [0, 1, 2]) {
      const g = this.swell(t + i * 0.13, 0.01, 0, 0.07, 0.06)
      const f = this.ctx.createBiquadFilter()
      f.type = 'highpass'
      f.frequency.value = 2500
      this.hiss(t + i * 0.13, 0.12).connect(f).connect(g).connect(this.out)
    }
  }

  burner(seconds: number): void {
    const t = this.ctx.currentTime
    const roar = this.ctx.createBiquadFilter()
    roar.type = 'lowpass'
    roar.frequency.setValueAtTime(260, t)
    roar.frequency.exponentialRampToValueAtTime(1300, t + seconds * 0.45)
    roar.frequency.exponentialRampToValueAtTime(300, t + seconds + 0.4)
    const g = this.swell(t, 0.07, seconds * 0.6, seconds * 0.4 + 0.35, 0.4)
    this.hiss(t, seconds + 0.6).connect(roar).connect(g).connect(this.out)
    this.tone(62, t, seconds, 0.2, 'sine', 1.5)
  }

  chime(tier: TierId): void {
    const t = this.ctx.currentTime
    const dull = tier === 'pigeon'
    for (const [freq, at] of CHIMES[tier]) {
      this.tone(freq, t + at, dull ? 0.35 : 1.2, 0.17, dull ? 'triangle' : 'sine', dull ? 0.94 : 1)
      if (!dull) {
        // Overtones that make a bell of a sine wave.
        this.tone(freq * 2.76, t + at, 0.45, 0.035)
        this.tone(freq * 2, t + at, 0.7, 0.04)
      }
    }
    if (dull) this.flap(t + 0.1)
    if (tier === 'aurora' || tier === 'outOfThisWorld') this.shimmer(t + 0.3, tier === 'aurora' ? 1.8 : 2.4)
  }

  private flap(t: number): void {
    for (let i = 0; i < 4; i++) {
      const f = this.ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = 700 - i * 70
      this.hiss(t + i * 0.12, 0.12).connect(f).connect(this.swell(t + i * 0.12, 0.02, 0, 0.07, 0.22)).connect(this.out)
    }
  }

  private shimmer(t: number, seconds: number): void {
    for (const [freq, pan] of [[1046.5, -0.5], [1318.5, 0.4], [1568, -0.2], [2093, 0.6]] as const) {
      const osc = this.ctx.createOscillator()
      osc.frequency.value = freq * (1 + pan * 0.004)
      const side = this.ctx.createStereoPanner()
      side.pan.value = pan
      osc.connect(side).connect(this.swell(t, seconds * 0.35, 0, seconds * 0.65, 0.025)).connect(this.echo)
      osc.start(t)
      osc.stop(t + seconds + 0.1)
    }
  }

  turbulence(): void {
    const t = this.ctx.currentTime
    this.tone(196, t, 0.55, 0.2, 'triangle', 0.55)
    this.tone(185, t + 0.05, 0.5, 0.12, 'triangle', 0.55)
    const f = this.ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(300, t)
    f.frequency.linearRampToValueAtTime(900, t + 0.25)
    f.frequency.linearRampToValueAtTime(250, t + 0.8)
    this.hiss(t, 1).connect(f).connect(this.swell(t, 0.12, 0.1, 0.6, 0.4)).connect(this.out)
  }

  /** A guess that missed, with a try left. */
  nudge(): void {
    const t = this.ctx.currentTime
    this.tone(220, t, 0.14, 0.14, 'triangle', 0.8)
    this.tone(196, t + 0.11, 0.18, 0.14, 'triangle', 0.8)
  }

  /** The last seconds of fuel. */
  tick(): void {
    this.tone(880, this.ctx.currentTime, 0.09, 0.22, 'triangle')
  }
}
