import { glowSprite, stampGlow, type Ctx } from './sprites.ts'
import { hex } from './colour.ts'

/** Something met on the way up. Drawn around its own origin. */
export interface Traveller {
  altitude: number
  /** Starting position across the sky, 0 to 1. */
  x: number
  /** Screen widths per second. Negative flies left. */
  speed: number
  scale: number
  draw: (ctx: Ctx, t: number, scale: number) => void
}

const beacon = glowSprite(hex('#ff8a6b'))
const sunGlint = glowSprite(hex('#ffe9b0'))

function bird(ctx: Ctx, x: number, y: number, s: number, flap: number): void {
  const lift = Math.sin(flap) * s * 0.45
  ctx.beginPath()
  ctx.moveTo(x - s, y - lift)
  ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - lift * 0.3, x, y)
  ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - lift * 0.3, x + s, y - lift)
  ctx.stroke()
}

const flock = (n: number): Traveller['draw'] => (ctx, t, s) => {
  ctx.strokeStyle = '#4c4560'
  ctx.lineWidth = 2.2 * s
  ctx.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1
    const rank = Math.ceil(i / 2)
    bird(ctx, -rank * 22 * s, side * rank * 11 * s + Math.sin(t + i) * 3, (9 - rank * 0.7) * s, t * 7 + i * 0.8)
  }
}

const kite = (a: string, b: string): Traveller['draw'] => (ctx, t, s) => {
  ctx.rotate(0.3 + Math.sin(t * 1.1) * 0.12)
  ctx.scale(s, s)
  const quarters = [[-20, a], [20, b]] as const
  for (const [x, colour] of quarters) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(0, -30)
    ctx.lineTo(x, -6)
    ctx.lineTo(0, 32)
    ctx.fill()
  }
  ctx.strokeStyle = '#fff3dc'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, -30)
  ctx.lineTo(0, 32)
  ctx.moveTo(-20, -6)
  ctx.lineTo(20, -6)
  ctx.stroke()
  const tail = (u: number) => Math.sin(u * 5 - t * 3) * (4 + u * 10)
  ctx.beginPath()
  for (let u = 0; u <= 1; u += 0.05) ctx.lineTo(tail(u), 32 + u * 74)
  ctx.stroke()
  for (const [i, u] of [0.3, 0.6, 0.9].entries()) {
    ctx.fillStyle = i % 2 ? a : b
    ctx.beginPath()
    const [x, y] = [tail(u), 32 + u * 74]
    ctx.moveTo(x, y)
    ctx.lineTo(x - 7, y - 4)
    ctx.lineTo(x - 7, y + 4)
    ctx.lineTo(x + 7, y - 4)
    ctx.lineTo(x + 7, y + 4)
    ctx.fill()
  }
}

/** Faces right; the scene flips it when it flies left. */
const jet: Traveller['draw'] = (ctx, t, s) => {
  ctx.scale(s, s)
  const trail = ctx.createLinearGradient(-420, 0, -30, 0)
  trail.addColorStop(0, 'rgb(255 250 240 / 0)')
  trail.addColorStop(1, 'rgb(255 250 240 / 0.75)')
  ctx.fillStyle = trail
  for (const y of [-2, 5]) {
    ctx.beginPath()
    ctx.moveTo(-30, y)
    ctx.lineTo(-420, y - 8)
    ctx.lineTo(-420, y + 8)
    ctx.fill()
  }
  ctx.fillStyle = '#c9705a'
  ctx.beginPath()
  ctx.moveTo(-36, -2)
  ctx.lineTo(-48, -21)
  ctx.lineTo(-37, -21)
  ctx.lineTo(-20, -4)
  ctx.fill()
  ctx.fillStyle = '#fff6e6'
  ctx.beginPath()
  ctx.ellipse(0, 0, 42, 7.5, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#d8b9b4'
  ctx.beginPath()
  ctx.ellipse(-2, 4, 37, 3.2, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#b5a2b4'
  ctx.beginPath()
  ctx.moveTo(9, 2)
  ctx.lineTo(-20, 23)
  ctx.lineTo(-29, 23)
  ctx.lineTo(-11, 2)
  ctx.fill()
  ctx.fillStyle = '#5c6c92'
  for (let x = -22; x < 26; x += 7) ctx.fillRect(x, -2.800, 3.200, 2.600)
  stampGlow(ctx, beacon, -44, -21, 14, Math.sin(t * 4) > 0.6 ? 0.9 : 0)
}

const weatherBalloon: Traveller['draw'] = (ctx, t, s) => {
  ctx.scale(s, s)
  ctx.rotate(Math.sin(t * 0.7) * 0.05)
  const g = ctx.createRadialGradient(-10, -12, 2, 0, 0, 34)
  g.addColorStop(0, 'rgb(255 255 255 / 0.98)')
  g.addColorStop(0.6, 'rgb(248 226 208 / 0.92)')
  g.addColorStop(1, 'rgb(196 152 168 / 0.9)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(0, 0, 28, 31, 0, 0, 7)
  ctx.moveTo(-5, 36)
  ctx.lineTo(0, 29)
  ctx.lineTo(5, 36)
  ctx.fill()
  ctx.strokeStyle = 'rgb(90 76 104 / 0.8)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 36)
  ctx.quadraticCurveTo(Math.sin(t) * 5, 60, 0, 84)
  ctx.stroke()
  ctx.fillStyle = '#e07a5a'
  ctx.beginPath()
  ctx.moveTo(-9, 62)
  ctx.lineTo(9, 62)
  ctx.lineTo(0, 49)
  ctx.fill()
  ctx.fillStyle = '#f4ead8'
  ctx.fillRect(-8, 84, 16, 13)
  ctx.fillStyle = '#46527c'
  ctx.fillRect(-5, 87, 10, 4)
}

const satellite: Traveller['draw'] = (ctx, t, s) => {
  ctx.scale(s, s)
  ctx.rotate(-0.35 + Math.sin(t * 0.2) * 0.1)
  ctx.strokeStyle = '#8e97ac'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-50, 0)
  ctx.lineTo(50, 0)
  ctx.stroke()
  for (const x of [-56, 22]) {
    ctx.fillStyle = '#24407e'
    ctx.fillRect(x, -12, 34, 24)
    ctx.strokeStyle = '#7fa4dd'
    ctx.lineWidth = 1
    ctx.strokeRect(x, -12, 34, 24)
    ctx.beginPath()
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(x + i * 8.5, -12)
      ctx.lineTo(x + i * 8.5, 12)
    }
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 34, 0)
    ctx.stroke()
  }
  ctx.fillStyle = '#e3b85c'
  ctx.fillRect(-12, -15, 24, 30)
  ctx.fillStyle = '#a67c38'
  ctx.fillRect(4, -15, 8, 30)
  ctx.fillStyle = '#eef0f4'
  ctx.beginPath()
  ctx.ellipse(0, -21, 12, 5, 0, 0, 7)
  ctx.fill()
  stampGlow(ctx, sunGlint, -40, -6, 46, 0.25 + 0.35 * Math.max(0, Math.sin(t * 0.6)))
}

export const TRAVELLERS: readonly Traveller[] = [
  { altitude: 2_600, x: 0.45, speed: 0.022, scale: 0.9, draw: flock(5) },
  { altitude: 800, x: 0.93, speed: -0.002, scale: 0.95, draw: kite('#e2654c', '#f0b24a') },
  { altitude: 3_300, x: 0.6, speed: -0.026, scale: 1.1, draw: flock(7) },
  { altitude: 4_700, x: 0.86, speed: -0.003, scale: 1.1, draw: kite('#3f8f8c', '#f6e2b8') },
  { altitude: 6_300, x: 0.3, speed: 0.02, scale: 0.8, draw: flock(3) },
  { altitude: 7_600, x: 0.18, speed: 0.004, scale: 0.8, draw: kite('#8a6fb8', '#f3a78f') },
  { altitude: 14_500, x: 0.2, speed: 0.05, scale: 0.9, draw: jet },
  { altitude: 19_000, x: 0.14, speed: 0.003, scale: 1, draw: weatherBalloon },
  { altitude: 23_500, x: 0.7, speed: -0.06, scale: 0.7, draw: jet },
  { altitude: 28_000, x: 0.85, speed: -0.004, scale: 0.8, draw: weatherBalloon },
  { altitude: 33_000, x: 0.3, speed: 0.045, scale: 1.05, draw: jet },
  { altitude: 38_000, x: 0.2, speed: 0.004, scale: 1.2, draw: weatherBalloon },
  { altitude: 45_000, x: 0.8, speed: -0.003, scale: 0.9, draw: weatherBalloon },
  { altitude: 101_000, x: 0.15, speed: 0.006, scale: 0.9, draw: satellite },
  { altitude: 106_500, x: 0.8, speed: -0.005, scale: 0.65, draw: satellite },
]
