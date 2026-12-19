import { seededRng } from '../game/rng.ts'
import { drawBalloon, makeBalloon, type BalloonArt } from './balloon.ts'
import { css, hex } from './colour.ts'
import { drawAurora, makeAuroraStrip, makeEarth, makeStars, type Earth, type Stars } from './cosmos.ts'
import { makeLandscape, type Land } from './landscape.ts'
import { balloonLayout, type Layout, type Screen } from './layout.ts'
import { fade, skyAt } from './palette.ts'
import type { Reaction } from './panda.ts'
import { cloudSprite, glowSprite, stampGlow, wispSprite, type CloudTint, type Ctx, type Sprite } from './sprites.ts'
import { TRAVELLERS } from './travellers.ts'

/** How long the balloon takes to reach a new altitude. */
export const CLIMB_MS = 1700
/** Metres of sky between the bottom and top of the screen. */
const VIEW_M = 6_000
const SPACE_HELMET_M = 85_000
const MAX_SCALE = 2

export interface SkyView { altitude: number; screen: Screen; reaction: Reaction | null }

interface Cloud { sprite: Sprite; altitude: number; x: number; speed: number; scale: number }
interface CloudLayer { clouds: Cloud[]; depth: number; alpha: number }
interface Art {
  land: Land[]
  stars: Stars
  earth: Earth
  far: CloudLayer
  mid: CloudLayer
  near: CloudLayer
  sea: { sprite: Sprite; x: number; row: number }[]
  glowing: Cloud[]
}

const DAY: CloudTint = { light: hex('#fffdf6'), base: hex('#fbe9dc'), shade: hex('#cdbcd2') }
const MIST: CloudTint = { light: hex('#ffffff'), base: hex('#fffaf2'), shade: hex('#f7ebe6') }
const GOLD: CloudTint = { light: hex('#fff6dc'), base: hex('#fbd8a9'), shade: hex('#cf9aa0') }

/** Shared with the altitude readout so the two move together. */
export const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2)
const wrap = (x: number) => ((((x + 0.25) % 1.5) + 1.5) % 1.5) - 0.25

export class SkyScene {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: Ctx
  private readonly calm: MediaQueryList
  private readonly resizer: ResizeObserver
  private readonly sun = glowSprite(hex('#ffd58a'))
  private readonly cool = glowSprite(hex('#bcd4ff'))
  private readonly warm = glowSprite(hex('#ffd9a0'))
  private readonly strips = [
    makeAuroraStrip('#5ff0b0', '#3f8fe0'), makeAuroraStrip('#7df5c0', '#9a6cf0'), makeAuroraStrip('#48d8c0', '#c06ce0'),
  ]

  private w = 0
  private h = 0
  private scale = 1
  private maxScale = MAX_SCALE
  private art: Art | null = null
  private balloon: BalloonArt | null = null
  private layout: Layout | null = null

  private view: SkyView = { altitude: 0, screen: 'home', reaction: null }
  private altitude = 0
  private climb: { from: number; to: number; start: number } | null = null
  private burn = 0
  private helmet = 0
  private wobbleStart = -1e9
  private meteor = { next: 3_000, start: -1e9, seed: 0 }

  private frame = 0
  private last = 0
  private slow = 0

  constructor(canvas: HTMLCanvasElement, view: SkyView) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })!
    this.calm = matchMedia('(prefers-reduced-motion: reduce)')
    this.view = view
    this.altitude = view.altitude
    this.helmet = +(view.altitude >= SPACE_HELMET_M)
    this.resizer = new ResizeObserver(() => this.resize())
    this.resizer.observe(canvas)
    this.calm.addEventListener('change', this.wake)
    document.addEventListener('visibilitychange', this.wake)
  }

  destroy(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.resizer.disconnect()
    this.calm.removeEventListener('change', this.wake)
    document.removeEventListener('visibilitychange', this.wake)
  }

  update(view: SkyView): void {
    const old = this.view
    if (view.altitude === old.altitude && view.screen === old.screen && view.reaction === old.reaction) return
    this.view = view
    const now = performance.now()
    if (this.calm.matches) {
      // No camera moves: dissolve from the old picture to the new one.
      const moved = view.altitude !== old.altitude || view.screen !== old.screen
      this.altitude = view.altitude
      this.climb = null
      if (moved) this.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' })
    } else {
      if (view.altitude !== old.altitude) this.climb = { from: this.altitude, to: view.altitude, start: now }
      if (view.reaction === 'turbulence' && old.reaction !== 'turbulence') this.wobbleStart = now
    }
    this.wake()
  }

  /** Runs only while there is something to see. Reduced motion draws single frames. */
  private readonly wake = (): void => {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    if (document.hidden || !this.art) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  private readonly tick = (now: number): void => {
    const dt = Math.min(100, Math.max(0, now - this.last))
    this.last = now
    this.advance(now, dt)
    this.draw(now / 1000)
    if (this.calm.matches) return
    this.watchSpeed(dt)
    this.frame = requestAnimationFrame(this.tick)
  }

  /** Trades sharpness for smoothness on devices that cannot keep up. */
  private watchSpeed(dt: number): void {
    this.slow = this.slow * 0.97 + (dt > 22 ? 0.03 : 0)
    if (this.slow > 0.6 && this.maxScale > 1) {
      this.maxScale = Math.max(1, this.maxScale - 0.5)
      this.slow = 0
      this.resize()
    }
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    this.w = w
    this.h = h
    this.scale = Math.min(this.maxScale, devicePixelRatio || 1)
    this.canvas.width = Math.round(w * this.scale)
    this.canvas.height = Math.round(h * this.scale)
    this.layout = balloonLayout(this.view.screen, w, h)
    this.balloon = makeBalloon(this.layout.size, this.scale)
    this.art = this.paint()
    this.wake()
  }

  private paint(): Art {
    const { w, h, scale } = this
    const rng = seededRng('clouds')
    // Soft shapes need few pixels.
    const soft = Math.min(1, scale)
    const big = Math.min(460, Math.max(230, w * 0.34))
    const day = Array.from({ length: 4 }, () => cloudSprite(rng, big, DAY, soft))
    const gold = Array.from({ length: 4 }, () => cloudSprite(rng, big, GOLD, soft))
    const mist = [0, 1, 2].map(() => cloudSprite(rng, big, MIST, soft))
    const cirrus = [0, 1].map(() => wispSprite(rng, big * 1.6, hex('#fff4e2'), soft))
    const glowing = [0, 1, 2].map(() => wispSprite(rng, Math.max(520, w * 0.75), hex('#a9dcff'), soft))

    const pick = (sprites: Sprite[]) => sprites[Math.floor(rng() * sprites.length)]!
    const crowd = Math.max(1, w / 700)
    const layer = (depth: number, alpha: number, gap: number, size: number, art?: Sprite[]): CloudLayer => {
      const clouds: Cloud[] = []
      for (let a = 2_300; a < 15_000; a += (gap / crowd) * (a > 8_000 && a < 13_000 ? 0.45 : 1) * (0.7 + rng() * 0.6)) {
        clouds.push({
          sprite: pick(art ?? (a > 8_500 ? gold : day)),
          altitude: a, x: rng() * 1.5 - 0.25, speed: (0.002 + rng() * 0.004) * depth, scale: size * (0.7 + rng() * 0.6),
        })
      }
      return { clouds, depth, alpha }
    }
    const far = layer(0.4, 0.75, 2_600, 0.55)
    for (let a = 14_000; a < 52_000; a += 3_200 / crowd) {
      far.clouds.push({ sprite: pick(cirrus), altitude: a, x: rng() * 1.5 - 0.25, speed: 0.002, scale: 0.8 + rng() * 0.5 })
    }
    const sea: Art['sea'] = []
    for (let row = 0; row < 4; row++) {
      const step = (big * (0.42 + row * 0.1)) / w
      for (let x = -0.2 + rng() * step; x < 1.2; x += step * (0.7 + rng() * 0.5)) sea.push({ sprite: pick(gold), x, row })
    }
    return {
      land: makeLandscape(w, h, scale),
      stars: makeStars(w, h, scale),
      earth: makeEarth(w, h, scale),
      far, mid: layer(0.8, 0.95, 1_500, 0.9), near: layer(1.5, 0.42, 3_400, 1.9, mist), sea,
      glowing: Array.from({ length: 12 }, (_, i) => ({
        sprite: glowing[i % 3]!, altitude: 56_000 + i * 2_700, x: rng() * 1.2 - 0.1, speed: 0.0015 + rng() * 0.002, scale: 0.8 + rng() * 0.5,
      })),
    }
  }

  private advance(now: number, dt: number): void {
    const toward = (from: number, to: number, ms: number) =>
      this.calm.matches ? to : from + (to - from) * (1 - Math.exp(-dt / ms))

    const goal = balloonLayout(this.view.screen, this.w, this.h)
    const at = this.layout ?? goal
    this.layout = { x: toward(at.x, goal.x, 260), y: toward(at.y, goal.y, 260), size: toward(at.size, goal.size, 260) }
    if (this.balloon && Math.abs(this.layout.size - goal.size) < 0.5 && Math.abs(this.balloon.unit * 1.77 - goal.size) > 2) {
      // Settled at a new size: repaint the cloth so it stays sharp.
      this.balloon = makeBalloon(goal.size, this.scale)
    }

    let burning = 0
    if (this.climb) {
      const p = Math.min(1, Math.max(0, (now - this.climb.start) / CLIMB_MS))
      this.altitude = this.climb.from + (this.climb.to - this.climb.from) * ease(p)
      if (this.climb.to > this.climb.from && p < 0.75) burning = 1
      if (p >= 1) this.climb = null
    }
    this.burn = toward(this.burn, burning, burning ? 90 : 240)
    this.helmet = toward(this.helmet, +(this.altitude >= SPACE_HELMET_M), 200)

    if (now > this.meteor.next) {
      this.meteor = { start: now, seed: this.meteor.seed + 1, next: now + 1_800 + ((this.meteor.seed * 733) % 2_600) }
    }
  }

  private draw(time: number): void {
    const { ctx, w, h, art, altitude: alt } = this
    if (!art || !this.balloon || !this.layout) return
    const t = this.calm.matches ? 1 : time
    const { x: bx, y: by, size } = this.layout
    const perMetre = h / VIEW_M
    // World things are placed relative to the middle of the balloon.
    const eye = by - size * 0.5
    const yOf = (a: number, depth: number) => eye - (a - alt) * perMetre * depth
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0)

    const sky = skyAt(alt)
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, css(sky.top))
    g.addColorStop(0.55, css(sky.mid))
    g.addColorStop(0.92, css(sky.low))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)

    this.drawStars(t, fade(alt, 42_000, 88_000))
    drawAurora(ctx, this.strips, w, h, (alt - 92_000) * perMetre * 0.1, t, fade(alt, 74_000, 88_000, 99_000, 118_000) * 0.8)

    const sunY = by - h * 0.3 + alt * perMetre * 0.045
    const sun = 1 - fade(alt, 38_000, 62_000)
    stampGlow(ctx, this.sun, w * 0.2, sunY, h * 0.75, 0.36 * sun)
    if (sun > 0) {
      ctx.globalAlpha = sun
      ctx.fillStyle = '#fff6d8'
      ctx.beginPath()
      ctx.arc(w * 0.2, sunY, Math.min(38, h * 0.04), 0, 7)
      ctx.fill()
      ctx.globalAlpha = 1
      stampGlow(ctx, this.sun, w * 0.2, sunY, h * 0.16, 0.9 * sun)
    }

    this.drawMeteor(time * 1000, fade(alt, 48_000, 55_000, 88_000, 100_000))
    for (const c of art.glowing) this.drawCloud(c, yOf(c.altitude, 0.35), t, 0.9 * fade(alt, 46_000, 60_000, 84_000, 94_000), 'lighter')
    this.drawClouds(art.far, yOf, t)

    const earth = fade(alt, 58_000, 100_000)
    if (earth > 0) {
      ctx.globalAlpha = fade(alt, 58_000, 72_000)
      ctx.drawImage(art.earth.sprite.image, 0, h * (1.02 - 0.22 * earth) - art.earth.rise, w, art.earth.sprite.h)
      ctx.globalAlpha = 1
    }
    this.drawCloudSea(t)
    for (const land of art.land) {
      const y = by + land.offset + alt * perMetre * land.drop
      if (y > h) continue
      ctx.drawImage(land.sprite.image, 0, y, w, land.sprite.h)
      const end = y + land.sprite.h - 1
      if (end < h) {
        ctx.fillStyle = land.base
        ctx.fillRect(0, end, w, h - end)
      }
    }
    this.drawClouds(art.mid, yOf, t)
    for (const o of TRAVELLERS) {
      const y = yOf(o.altitude, 0.9)
      if (y < -140 || y > h + 140) continue
      ctx.save()
      ctx.translate(wrap(o.x + t * o.speed) * w, y)
      if (o.speed < 0) ctx.scale(-1, 1)
      o.draw(ctx, t, o.scale)
      ctx.restore()
    }

    this.drawShadow(alt)
    this.drawBalloon(t, bx, by, size)
    this.drawClouds(art.near, yOf, t)
  }

  private drawShadow(alt: number): void {
    const { x, y, size } = this.layout!
    const near = 1 - fade(alt, 0, 900)
    if (near <= 0) return
    const { ctx } = this
    ctx.fillStyle = `rgb(40 70 40 / ${0.35 * near})`
    ctx.beginPath()
    ctx.ellipse(x + size * 0.03, y + 2 + (alt * this.h) / VIEW_M, size * 0.17, size * 0.018, 0, 0, 7)
    ctx.fill()
  }

  private drawBalloon(t: number, x: number, y: number, size: number): void {
    const still = this.calm.matches
    const aloft = fade(this.altitude, 0, 800)
    const since = (performance.now() - this.wobbleStart) / 1000
    const wobble = since < 2 && !still ? Math.sin(since * 17) * Math.exp(-since * 2.1) : 0
    const bob = still ? 0 : Math.sin(t * 1.1) * size * 0.012 * aloft
    const sway = still ? 0 : Math.sin(t * 0.7) * 0.022 * aloft + Math.sin(t * 0.5) * 0.004
    drawBalloon(this.ctx, this.balloon!, x + wobble * size * 0.05, y + bob + Math.abs(wobble) * size * 0.03, {
      size, tilt: sway + wobble * 0.16, burn: this.burn, night: fade(this.altitude, 40_000, 80_000),
      helmet: this.helmet, reaction: this.climb ? null : this.view.reaction, t,
    })
  }

  private drawStars(t: number, alpha: number): void {
    if (alpha <= 0) return
    const { ctx, w, h } = this
    const { tile, bright } = this.art!.stars
    const shift = ((this.altitude / VIEW_M) * h * 0.03) % h
    ctx.globalAlpha = alpha
    ctx.drawImage(tile.image, 0, shift, w, h)
    ctx.drawImage(tile.image, 0, shift - h, w, h)
    ctx.globalAlpha = 1
    for (const s of bright) {
      const y = (s.y + shift * 1.4) % h
      const twinkle = 0.65 + 0.35 * Math.sin(t * 1.7 + s.phase)
      stampGlow(ctx, s.warm ? this.warm : this.cool, s.x, y, s.r * 7, alpha * twinkle)
      ctx.globalAlpha = alpha * twinkle
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(s.x, y, s.r * 0.6, 0, 7)
      ctx.fill()
      ctx.globalAlpha = 1
    }
  }

  private drawMeteor(now: number, alpha: number): void {
    const p = (now - this.meteor.start) / 900
    if (alpha <= 0 || p < 0 || p > 1 || this.calm.matches) return
    const { ctx, w, h } = this
    const rng = seededRng(`meteor${this.meteor.seed}`)
    const x = w * (0.25 + rng() * 0.8) - p * w * 0.35
    const y = h * rng() * 0.5 + p * h * 0.28
    const [dx, dy] = [w * 0.16, -h * 0.128]
    const a = alpha * Math.sin(p * Math.PI)
    const g = ctx.createLinearGradient(x, y, x + dx, y + dy)
    g.addColorStop(0, `rgb(255 246 220 / ${a})`)
    g.addColorStop(1, 'rgb(150 180 255 / 0)')
    ctx.strokeStyle = g
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
    stampGlow(ctx, this.warm, x, y, 22, a)
  }

  private drawCloud(c: Cloud, y: number, t: number, alpha: number, blend: GlobalCompositeOperation = 'source-over'): void {
    const { ctx, w, h } = this
    const cw = c.sprite.w * c.scale
    const ch = c.sprite.h * c.scale
    if (alpha <= 0.01 || y < -ch || y > h + ch) return
    ctx.globalAlpha = alpha
    ctx.globalCompositeOperation = blend
    ctx.drawImage(c.sprite.image, wrap(c.x + t * c.speed) * w - cw / 2, y - ch / 2, cw, ch)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }

  private drawClouds(layer: CloudLayer, yOf: (a: number, depth: number) => number, t: number): void {
    for (const c of layer.clouds) this.drawCloud(c, yOf(c.altitude, layer.depth), t, layer.alpha)
  }

  /** The floor of cloud seen from above, sinking slowly as the climb goes on. */
  private drawCloudSea(t: number): void {
    const { ctx, w, h, altitude: alt } = this
    const alpha = fade(alt, 10_500, 15_000, 48_000, 64_000)
    if (alpha <= 0) return
    const top = h * (0.72 + 0.26 * Math.min(1, Math.max(0, (alt - 12_000) / 46_000)))
    for (let row = 0; row < 4; row++) {
      const y = top + row * h * 0.07
      ctx.globalAlpha = alpha * 0.8
      const g = ctx.createLinearGradient(0, y, 0, y + h * 0.1)
      g.addColorStop(0, 'rgb(250 214 170 / 0)')
      g.addColorStop(1, 'rgb(240 190 160 / 0.9)')
      ctx.fillStyle = g
      ctx.fillRect(0, y, w, h - y)
      ctx.globalAlpha = alpha
      for (const c of this.art!.sea) {
        if (c.row !== row) continue
        const cw = c.sprite.w * (0.62 + row * 0.2)
        ctx.drawImage(c.sprite.image, wrap(c.x + t * 0.0012 * (row + 1)) * w - cw / 2, y - cw * 0.22, cw, cw * 0.56)
      }
    }
    ctx.globalAlpha = 1
  }
}
