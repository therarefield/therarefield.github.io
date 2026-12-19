import { seededRng, type Rng } from '../game/rng.ts'
import { css, hex, mix } from './colour.ts'
import { makeSprite, type Ctx, type Sprite } from './sprites.ts'

/** One band of land. `drop` is how fast it falls away as the balloon climbs. */
export interface Land { sprite: Sprite; offset: number; drop: number; base: string }

type Ridge = (x: number) => number

function ridge(rng: Rng, amp: number, waves: number, w: number): Ridge {
  const parts = Array.from({ length: 4 }, (_, i) => ({
    f: ((waves * (i + 1)) / w) * Math.PI * 2 * (0.8 + rng() * 0.4), p: rng() * 7, a: amp / (i * 1.4 + 1),
  }))
  return (x) => parts.reduce((y, { f, p, a }) => y + Math.sin(x * f + p) * a, 0)
}

function fillRidge(ctx: Ctx, top: Ridge, w: number, h: number, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + 4; x += 4) ctx.lineTo(x, top(x))
  ctx.lineTo(w + 4, h)
  ctx.fill()
}

const down = (ctx: Ctx, y0: number, y1: number, ...colours: string[]): CanvasGradient => {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c))
  return g
}

function tree(ctx: Ctx, rng: Rng, x: number, y: number, s: number, dark: string, mid: string, lit: string): void {
  ctx.strokeStyle = '#5d4038'
  ctx.lineWidth = s * 0.09
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, y - s * 0.5)
  ctx.moveTo(x, y - s * 0.3)
  ctx.lineTo(x + s * 0.14, y - s * 0.5)
  ctx.stroke()
  const blobs = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2
    return [x + Math.cos(a) * s * 0.2, y - s * 0.72 + Math.sin(a) * s * 0.19, s * (0.2 + rng() * 0.08)] as const
  })
  for (const [dx, dy, dr, colour] of [[0, 0.05, 1, dark], [-0.03, 0, 0.9, mid], [-0.09, -0.08, 0.5, lit]] as const) {
    ctx.fillStyle = colour
    for (const [bx, by, r] of blobs) {
      ctx.beginPath()
      ctx.arc(bx + dx * s, by + dy * s, r * dr, 0, 7)
      ctx.fill()
    }
  }
}

function poplar(ctx: Ctx, x: number, y: number, s: number, dark: string, lit: string): void {
  for (const [dx, k, colour] of [[0, 1, dark], [-0.035, 0.62, lit]] as const) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.ellipse(x + dx * s, y - s * 0.5, s * 0.13 * k, s * 0.5 * (k * 0.3 + 0.7), 0, 0, 7)
    ctx.fill()
  }
}

function cottage(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.fillStyle = '#f6e3c4'
  ctx.fillRect(x, y - s * 0.5, s, s * 0.52)
  ctx.fillStyle = 'rgb(150 100 110 / 0.35)'
  ctx.fillRect(x + s * 0.68, y - s * 0.5, s * 0.32, s * 0.52)
  ctx.fillStyle = '#8d4a3c'
  ctx.fillRect(x + s * 0.72, y - s * 1.08, s * 0.13, s * 0.3)
  ctx.fillStyle = '#b8604a'
  ctx.beginPath()
  ctx.moveTo(x - s * 0.1, y - s * 0.48)
  ctx.lineTo(x + s * 0.18, y - s * 0.98)
  ctx.lineTo(x + s * 0.84, y - s * 0.98)
  ctx.lineTo(x + s * 1.1, y - s * 0.48)
  ctx.fill()
  ctx.fillStyle = '#ffcf6b'
  for (const u of [0.16, 0.48]) ctx.fillRect(x + s * u, y - s * 0.36, s * 0.16, s * 0.18)
}

/** The dawn country below, from far mountains to the launch meadow. */
export function makeLandscape(w: number, h: number, scale: number): Land[] {
  const unit = Math.min(1.25, Math.max(0.75, h / 850))
  const band = (seed: string, offset: number, drop: number, height: number, base: string,
    draw: (ctx: Ctx, rng: Rng, height: number) => void): Land => {
    const bh = height * h
    return {
      offset: offset * h, drop, base,
      sprite: makeSprite(w, bh, scale, (ctx) => draw(ctx, seededRng(seed), bh)),
    }
  }
  const flecks = (ctx: Ctx, rng: Rng, top: Ridge, bh: number, n: number, colours: string[], size: number) => {
    for (let i = 0; i < n; i++) {
      const x = rng() * w
      const u = rng() ** 1.6
      const y = top(x) + 4 + u * bh
      ctx.strokeStyle = colours[Math.floor(rng() * colours.length)]!
      ctx.lineWidth = size * (0.5 + u)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 6 * size, y - 2, x + (10 + rng() * 16) * size, y + rng() * 3)
      ctx.stroke()
    }
  }

  return [
    band('mountains', -0.3, 0.22, 0.3, '#c9b3bd', (ctx, rng, bh) => {
      const top = ridge(rng, bh * 0.14, 2.2, w)
      const y = (x: number) => bh * 0.3 + top(x) - Math.abs(Math.sin(x * 0.012 + 1)) * bh * 0.12
      fillRidge(ctx, y, w, bh, down(ctx, 0, bh, '#a99cc0', '#e3bfb5', '#c9b3bd'))
      ctx.globalCompositeOperation = 'source-atop'
      ctx.strokeStyle = 'rgb(255 226 190 / 0.5)'
      ctx.lineWidth = 3
      ctx.beginPath()
      for (let x = 0; x <= w; x += 4) ctx.lineTo(x, y(x) + 1)
      ctx.stroke()
    }),
    band('far-hills', -0.22, 0.4, 0.28, '#a5b394', (ctx, rng, bh) => {
      const top = ridge(rng, bh * 0.07, 1.6, w)
      const y = (x: number) => bh * 0.25 + top(x)
      for (let x = rng() * 30; x < w; x += 14 + rng() * 60) poplar(ctx, x, y(x) + 5, (16 + rng() * 16) * unit, '#7f9a92', '#a4b59b')
      fillRidge(ctx, y, w, bh, down(ctx, bh * 0.15, bh * 0.9, '#b9c49c', '#93ab8e', '#a5b394'))
      flecks(ctx, rng, y, bh * 0.6, w / 7, ['rgb(255 234 180 / 0.35)', 'rgb(90 120 110 / 0.2)'], 0.8)
    }),
    band('near-hills', -0.145, 0.68, 0.3, '#7fa06a', (ctx, rng, bh) => {
      const top = ridge(rng, bh * 0.09, 1.1, w)
      const y = (x: number) => bh * 0.27 + top(x)
      const cx = w * (w > 900 ? 0.44 : 0.14)
      fillRidge(ctx, y, w, bh, down(ctx, bh * 0.15, bh, '#b4c877', '#86a967', '#7fa06a'))
      // Ploughed strips, sewn on like the balloon's patches.
      ctx.save()
      ctx.globalCompositeOperation = 'source-atop'
      for (let i = 0; i < 7; i++) {
        const x = (i + rng() * 0.6) * (w / 6)
        ctx.fillStyle = ['#d9c66b', '#94b464', '#c8ce7e'][i % 3]! + 'aa'
        ctx.beginPath()
        ctx.ellipse(x, y(x) + bh * (0.12 + rng() * 0.12), w * 0.11 + 30, bh * 0.045, (rng() - 0.5) * 0.3, 0, 7)
        ctx.fill()
      }
      ctx.restore()
      flecks(ctx, rng, y, bh * 0.6, w / 4, ['rgb(255 240 170 / 0.4)', 'rgb(60 100 70 / 0.22)'], 1)
      cottage(ctx, cx, y(cx) + 7, 34 * unit)
      for (let x = 10 + rng() * 40; x < w; x += 34 + rng() * 120) {
        if (x > cx - 26 && x < cx + 48 * unit) continue
        tree(ctx, rng, x, y(x) + 6, (38 + rng() * 22) * unit, '#557a56', '#73975c', '#b3c06d')
      }
    }),
    band('meadow', -0.035, 1, 0.62, '#4f7f4c', (ctx, rng, bh) => {
      const top = ridge(rng, bh * 0.014, 0.8, w)
      const y = (x: number) => bh * 0.05 + top(x)
      fillRidge(ctx, y, w, bh, down(ctx, 0, bh, '#a9c667', '#7aa858', '#5b8d50', '#4f7f4c'))
      flecks(ctx, rng, y, bh * 0.9, w * 1.1, ['rgb(226 232 140 / 0.4)', 'rgb(50 100 60 / 0.26)', 'rgb(130 180 90 / 0.5)'], 1.5)
      const petals = ['#fff3dc', '#f3a78f', '#f7cf62', '#b9a2dd', '#e8745c']
      for (let i = 0; i < w / 5; i++) {
        const u = rng() ** 1.5
        const fx = rng() * w
        const fy = y(fx) + 10 + u * bh * 0.85
        const s = (1 + u * 2.6) * unit
        ctx.strokeStyle = '#47764a'
        ctx.lineWidth = s * 0.5
        ctx.beginPath()
        ctx.moveTo(fx, fy)
        ctx.lineTo(fx + s * 0.4, fy + s * 3.4)
        ctx.stroke()
        ctx.fillStyle = petals[Math.floor(rng() * petals.length)]!
        for (let k = 0; k < 5; k++) {
          ctx.beginPath()
          ctx.arc(fx + Math.cos(k * 1.257) * s, fy + Math.sin(k * 1.257) * s, s * 0.72, 0, 7)
          ctx.fill()
        }
        ctx.fillStyle = css(mix(hex('#f7cf62'), hex('#c9702e'), rng()))
        ctx.beginPath()
        ctx.arc(fx, fy, s * 0.55, 0, 7)
        ctx.fill()
      }
    }),
  ]
}
