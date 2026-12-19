import { seededRng } from '../game/rng.ts'
import { css, hex } from './colour.ts'
import { makeSprite, type Ctx, type Sprite } from './sprites.ts'

export interface BrightStar { x: number; y: number; r: number; phase: number; warm: boolean }
export interface Stars { tile: Sprite; bright: BrightStar[] }

/** Faint stars live on one tile that repeats vertically; bright ones twinkle. */
export function makeStars(w: number, h: number, scale: number): Stars {
  const rng = seededRng('stars')
  const tile = makeSprite(w, h, scale, (ctx) => {
    // A dusty river of light. Wrapped so the tile's edges meet.
    for (let i = 0; i < 90; i++) {
      const u = rng()
      const x = w * (0.12 + 0.76 * u) + (rng() - 0.5) * w * 0.12
      const y0 = h * (0.5 + 0.32 * Math.sin(u * Math.PI * 2)) + (rng() - 0.5) * h * 0.14
      const r = h * (0.05 + rng() * 0.11)
      const c = hex(['#5a6fc0', '#8a6fc4', '#4f9cb8'][i % 3]!)
      for (const y of [y0 - h, y0, y0 + h]) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, css(c, 0.05))
        g.addColorStop(1, css(c, 0))
        ctx.fillStyle = g
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
    }
    for (let i = 0; i < (w * h) / 900; i++) {
      ctx.fillStyle = `rgb(${rng() < 0.2 ? '255 225 190' : '225 235 255'} / ${0.15 + rng() ** 3 * 0.75})`
      const s = 0.4 + rng() ** 4 * 1.3
      ctx.beginPath()
      ctx.arc(rng() * w, rng() * h, s, 0, 7)
      ctx.fill()
    }
  })
  const bright = Array.from({ length: Math.round(26 + w / 40) }, () => ({
    x: rng() * w, y: rng() * h, r: 1 + rng() ** 2 * 1.9, phase: rng() * 7, warm: rng() < 0.3,
  }))
  return { tile, bright }
}

/** The curve of the Earth with its lit rim of air. Its top edge is at y = `rise`. */
export interface Earth { sprite: Sprite; rise: number }

export function makeEarth(w: number, h: number, scale: number): Earth {
  const rng = seededRng('earth')
  const R = Math.max(w * 1.05, h * 0.95)
  const rise = 90
  const depth = h * 0.5 + rise
  const sprite = makeSprite(w, depth, scale, (ctx) => {
    const cx = w * 0.5
    const cy = rise + R
    const g = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R + rise)
    const at = (r: number) => (r - R * 0.6) / (R + rise - R * 0.6)
    g.addColorStop(0, '#0c2c55')
    g.addColorStop(at(R * 0.9), '#1d5f92')
    g.addColorStop(at(R - 12), '#4fa6c8')
    g.addColorStop(at(R - 2), '#c9f1ee')
    g.addColorStop(at(R + 3), 'rgb(140 220 245 / 0.75)')
    g.addColorStop(at(R + 22), 'rgb(80 160 235 / 0.28)')
    g.addColorStop(1, 'rgb(60 110 220 / 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, depth)

    ctx.beginPath()
    ctx.arc(cx, cy, R - 3, 0, 7)
    ctx.clip()
    // Land and weather: soft smears that follow the curve.
    const smear = (n: number, colour: () => string, long: number, thick: number) => {
      for (let i = 0; i < n; i++) {
        const r = R - 8 - rng() ** 1.5 * depth * 0.95
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate((rng() - 0.5) * 1.3)
        ctx.translate(0, -r)
        ctx.rotate((rng() - 0.5) * 0.16)
        ctx.scale(long * (0.3 + rng()), thick * (0.3 + rng()) * (0.4 + ((R - r) / depth) * 1.2))
        const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        const c = colour()
        soft.addColorStop(0, `rgb(${c} / 0.3)`)
        soft.addColorStop(0.5, `rgb(${c} / 0.16)`)
        soft.addColorStop(1, `rgb(${c} / 0)`)
        ctx.fillStyle = soft
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
      }
    }
    smear(34, () => (rng() < 0.6 ? '104 160 98' : '206 180 116'), 110, 34)
    smear(230, () => '255 255 255', 90, 11)
  })
  return { sprite, rise }
}

export const makeAuroraStrip = (low: string, high: string): Sprite =>
  makeSprite(2, 128, 1, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, css(hex(high), 0))
    g.addColorStop(0.45, css(hex(high), 0.32))
    g.addColorStop(0.82, css(hex(low), 0.75))
    g.addColorStop(0.93, css(hex(low), 0.5))
    g.addColorStop(1, css(hex(low), 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 2, 128)
  })

/** Curtains of light, drawn as many thin stretched strips. */
export function drawAurora(ctx: Ctx, strips: Sprite[], w: number, h: number, y: number, t: number, alpha: number): void {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  // Whole pixels, or the seams between strips show up as a grid.
  const step = Math.max(4, Math.round(w / 180))
  strips.forEach((strip, k) => {
    for (let x = -step; x < w + step; x += step) {
      const u = (x / Math.max(w, 700)) * 5 + k * 2.1
      const wave = Math.sin(u + t * 0.16) + 0.5 * Math.sin(u * 2.3 - t * 0.11 + k)
      const ray = 0.55 + 0.45 * Math.sin(u * 9 + t * 0.5 + Math.sin(u * 4) * 2)
      const tall = h * (0.2 + 0.1 * Math.sin(u * 1.7 + k + t * 0.07) + 0.05 * ray)
      const foot = y + h * (0.3 + k * 0.11) + wave * h * 0.055
      ctx.globalAlpha = alpha * (0.35 + 0.65 * ray) * (0.7 + 0.3 * Math.sin(u * 0.8 - t * 0.13))
      ctx.drawImage(strip.image, x, foot - tall, step, tall)
    }
  })
  ctx.restore()
}
