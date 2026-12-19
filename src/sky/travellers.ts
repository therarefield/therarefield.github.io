import { glowSprite, stampGlow, type Ctx } from './sprites.ts'
import { hex } from './colour.ts'
import { seededRng } from '../game/rng.ts'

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

const rocks = (seed: number): Traveller['draw'] => (ctx, t, s) => {
  const rng = seededRng(`rocks${seed}`)
  ctx.scale(s, s)
  for (let i = 0; i < 5; i++) {
    const [x, y, r] = [(rng() - 0.5) * 130, (rng() - 0.5) * 70, 5 + rng() ** 2 * 20]
    ctx.save()
    ctx.translate(x, y + Math.sin(t * 0.5 + i) * 3)
    ctx.rotate(t * (rng() - 0.5) * 0.5 + i)
    const g = ctx.createLinearGradient(-r, -r, r, r)
    g.addColorStop(0, '#d9bfa4')
    g.addColorStop(0.5, '#8c7078')
    g.addColorStop(1, '#3c3350')
    ctx.fillStyle = g
    ctx.beginPath()
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2
      const d = r * (0.75 + rng() * 0.35)
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.82)
    }
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgb(50 38 66 / 0.45)'
    ctx.beginPath()
    ctx.ellipse(r * 0.2, -r * 0.1, r * 0.22, r * 0.16, 0.4, 0, 7)
    ctx.fill()
    ctx.restore()
  }
}

const comet: Traveller['draw'] = (ctx, t, s) => {
  ctx.scale(s, s)
  ctx.rotate(-0.28)
  ctx.globalCompositeOperation = 'lighter'
  for (const [long, wide, colour] of [[300, 26, '120 200 255'], [210, 13, '255 236 190']] as const) {
    const g = ctx.createLinearGradient(0, 0, -long, 0)
    g.addColorStop(0, `rgb(${colour} / 0.6)`)
    g.addColorStop(1, `rgb(${colour} / 0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(4, -5)
    ctx.quadraticCurveTo(-long * 0.5, -wide * 0.5, -long, -wide + Math.sin(t * 2) * 5)
    ctx.lineTo(-long, wide * 0.5)
    ctx.quadraticCurveTo(-long * 0.5, wide * 0.4, 4, 5)
    ctx.fill()
  }
  stampGlow(ctx, sunGlint, 0, 0, 40, 0.9)
  ctx.fillStyle = '#fffdf2'
  ctx.beginPath()
  ctx.arc(0, 0, 6, 0, 7)
  ctx.fill()
}

/** Somebody threw it very hard. */
const paperPlane: Traveller['draw'] = (ctx, t, s) => {
  ctx.scale(s, s)
  ctx.rotate(-0.15 + Math.sin(t * 0.8) * 0.12)
  for (const [colour, ...points] of [
    ['#fff6e4', 34, 0, -26, -20, -14, -2], ['#cdbfd0', 34, 0, -14, -2, -18, 13], ['#f0dfc6', 34, 0, -18, 13, -30, 5],
  ] as [string, ...number[]][]) {
    ctx.fillStyle = colour
    ctx.beginPath()
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!)
    ctx.fill()
  }
}

/** A pigeon who took the rules as a challenge. */
const astroPigeon: Traveller['draw'] = (ctx, t, s) => {
  ctx.scale(s, s)
  ctx.rotate(Math.sin(t * 0.6) * 0.2)
  const wing = Math.sin(t * 2.2) * 9
  ctx.fillStyle = '#7f7a8c'
  ctx.beginPath()
  ctx.moveTo(-18, 2)
  ctx.lineTo(-40, -4)
  ctx.lineTo(-38, 8)
  ctx.fill()
  ctx.fillStyle = '#a9a3b3'
  ctx.beginPath()
  ctx.ellipse(-2, 4, 23, 13, -0.12, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#5f9a8c'
  ctx.beginPath()
  ctx.ellipse(17, -5, 9, 11, 0.4, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#a9a3b3'
  ctx.beginPath()
  ctx.arc(22, -14, 9, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#f2a65a'
  ctx.beginPath()
  ctx.moveTo(30, -16)
  ctx.lineTo(37, -12)
  ctx.lineTo(29, -10)
  ctx.fill()
  ctx.fillStyle = '#2c2a35'
  ctx.beginPath()
  ctx.arc(25, -16, 2, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#8b8598'
  ctx.beginPath()
  ctx.moveTo(8, 0)
  ctx.quadraticCurveTo(-8, -16 - wing, -24, -10 - wing)
  ctx.quadraticCurveTo(-14, 6, 4, 8)
  ctx.fill()
  ctx.fillStyle = 'rgb(200 230 255 / 0.22)'
  ctx.strokeStyle = 'rgb(240 250 255 / 0.85)'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(24, -14, 18, 0, 7)
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(24, -14, 13, 3.6, 4.5)
  ctx.stroke()
}

const GAP_M = 4_000
const met = new Map<number, Traveller>()

/** One small thing to meet every few kilometres, for ever. */
function wanderer(i: number): Traveller {
  const known = met.get(i)
  if (known) return known
  const rng = seededRng(`wanderer${i}`)
  const altitude = i * GAP_M + rng() * GAP_M * 0.6
  const belt = altitude > 232_000 && altitude < 272_000
  const roll = rng()
  const draw = belt ? rocks(i)
    : altitude < 190_000 && roll < 0.6 ? satellite
    : roll < 0.45 ? rocks(i) : roll < 0.68 ? comet : roll < 0.74 ? satellite : roll < 0.89 ? paperPlane : astroPigeon
  const speed = (draw === comet ? 0.035 : 0.005) * (0.7 + rng() * 0.6) * (rng() < 0.5 ? -1 : 1)
  const made = { altitude, x: rng() < 0.5 ? rng() * 0.28 : 0.72 + rng() * 0.28, speed, scale: 0.7 + rng() * 0.5, draw }
  if (met.size > 40) met.clear()
  met.set(i, made)
  return made
}

const LOW_ORBIT = TRAVELLERS.filter((o) => o.altitude > 60_000)
export function spaceTravellers(altitude: number): Traveller[] {
  const first = Math.max(Math.ceil(112_000 / GAP_M), Math.floor(altitude / GAP_M) - 2)
  const last = Math.floor(altitude / GAP_M) + 3
  const near = altitude < 125_000 ? [...LOW_ORBIT] : []
  for (let i = first; i <= last; i++) near.push(wanderer(i))
  return near
}
