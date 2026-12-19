import { seededRng } from '../game/rng.ts'
import { hex } from './colour.ts'
import type { Reaction } from './panda.ts'
import { glowSprite, stampGlow, type Ctx } from './sprites.ts'

/** Where the balloon is, so each celebration can gather around it. */
export interface Stage { w: number; h: number; x: number; y: number; size: number }

const gold = glowSprite(hex('#ffc94d'))
const pale = glowSprite(hex('#fff2c4'))
const white = glowSprite(hex('#ffffff'))

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const easeOut = (p: number) => 1 - (1 - clamp(p)) ** 3
/** Rises over `up` seconds, holds, and is gone by `end`. */
const envelope = (age: number, up: number, hold: number, end: number) =>
  Math.min(clamp(age / up), 1 - clamp((age - hold) / (end - hold)))

/** How strongly a reveal turns the sky to night, so light can be seen against it. */
export const dusk = (kind: Reaction | null, age: number): number =>
  kind === 'aurora' ? 0.86 * envelope(age, 0.35, 2.6, 4.5) : kind === 'outOfThisWorld' ? 0.74 * envelope(age, 0.3, 2.4, 4.5) : 0

export const auroraFlood = (kind: Reaction | null, age: number): number =>
  kind === 'aurora' ? envelope(age, 0.5, 2.8, 4.8) : 0

/** OUT OF THIS WORLD briefly slows the world down. */
export const timeRate = (kind: Reaction | null, realAge: number): number =>
  kind === 'outOfThisWorld' ? 1 - 0.75 * envelope(realAge, 0.12, 0.8, 1.6) : 1

function starShape(ctx: Ctx, x: number, y: number, r: number, turn: number): void {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = turn + (i / 10) * Math.PI * 2
    const k = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  ctx.fill()
}

function softDot(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  if (alpha <= 0 || r <= 0) return
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgb(${rgb} / ${alpha})`)
  g.addColorStop(0.5, `rgb(${rgb} / ${alpha * 0.7})`)
  g.addColorStop(1, `rgb(${rgb} / 0)`)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

/** Behind the balloon. */
export function drawBehind(ctx: Ctx, kind: Reaction, age: number, s: Stage): void {
  const cy = s.y - s.size * 0.62
  if (kind === 'cloudbreaker') {
    const a = envelope(age, 0.15, 0.8, 2.2)
    if (a <= 0) return
    ctx.save()
    ctx.translate(s.x, cy)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 10; i++) {
      ctx.save()
      ctx.rotate((i / 10) * Math.PI * 2 + age * 0.12)
      const len = s.size * (0.75 + 0.2 * (i % 3)) * easeOut(age / 0.6)
      const g = ctx.createLinearGradient(0, 0, len, 0)
      g.addColorStop(0.2, `rgb(255 250 225 / ${0.34 * a})`)
      g.addColorStop(1, 'rgb(255 250 225 / 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(len, -s.size * 0.07)
      ctx.lineTo(len, s.size * 0.07)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  if (kind === 'outOfThisWorld') {
    const a = envelope(age, 0.2, 2, 4)
    if (a <= 0) return
    const reach = Math.hypot(s.w, s.h)
    ctx.save()
    ctx.translate(s.x, cy)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 18; i++) {
      ctx.save()
      ctx.rotate((i / 18) * Math.PI * 2 + age * 0.22)
      const len = reach * (i % 2 ? 0.55 : 0.85) * easeOut(age / 0.5)
      const g = ctx.createLinearGradient(0, 0, len, 0)
      g.addColorStop(0, `rgb(255 214 110 / ${0.5 * a})`)
      g.addColorStop(1, 'rgb(255 170 60 / 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(len, -len * 0.05)
      ctx.lineTo(len, len * 0.05)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
    stampGlow(ctx, gold, s.x, cy, s.size * 1.25, 0.9 * a)
    stampGlow(ctx, pale, s.x, cy, s.size * 0.8, 0.7 * a)
  }
  if (kind === 'aurora') stampGlow(ctx, white, s.x, cy, s.size * 0.9, 0.16 * auroraFlood(kind, age))
}

function pigeon(ctx: Ctx, age: number, s: Stage): void {
  const u = age / 2.6
  if (u < 1) {
    const k = s.size * 0.0034
    ctx.save()
    // A weary arc past the basket, losing height all the way.
    ctx.translate(s.x + (u * 1.5 - 0.72) * s.size, s.y - s.size * (0.52 + 0.2 * Math.sin(u * 2.6) - u * 0.35))
    ctx.scale(k, k)
    ctx.rotate(0.1 + Math.sin(age * 9) * 0.05)
    ctx.globalAlpha = Math.min(1, u * 8, (1 - u) * 6)
    const wing = Math.sin(age * 12) * 0.9
    const part = (colour: string, draw: () => void) => {
      ctx.fillStyle = colour
      ctx.beginPath()
      draw()
      ctx.fill()
    }
    part('#7d7480', () => {
      ctx.moveTo(-20, 0)
      ctx.lineTo(-44, 5)
      ctx.lineTo(-42, -5)
      ctx.lineTo(-18, -9)
    })
    part('#aaa0a8', () => ctx.ellipse(0, 0, 25, 14, 0.12, 0, 7))
    part('#6f8f8c', () => ctx.ellipse(19, -8, 10, 11, 0.5, 0, 7))
    part('#938992', () => ctx.arc(25, -15, 9, 0, 7))
    part('#e0a050', () => {
      ctx.moveTo(32, -17)
      ctx.lineTo(42, -11)
      ctx.lineTo(31, -11)
    })
    part('#f7efe2', () => ctx.arc(27, -17, 3.4, 0, 7))
    part('#33263a', () => ctx.arc(28, -15.8, 1.8, 0, 7))
    part('#938992', () => ctx.rect(22, -22, 9, 4.2)) // a heavy eyelid
    part('#8b818c', () => {
      ctx.moveTo(8, -6)
      ctx.quadraticCurveTo(-8, -6 - wing * 44, -30, -8 - wing * 38)
      ctx.quadraticCurveTo(-18, -2, -10, 2)
    })
    ctx.restore()
  }
  // One lonely feather.
  const f = (age - 0.35) / 3.4
  if (f > 0 && f < 1) {
    ctx.save()
    ctx.translate(s.x - s.size * 0.12 + Math.sin(age * 2.4) * s.size * 0.12, s.y - s.size * (0.78 - f * 0.72))
    ctx.rotate(0.7 + Math.cos(age * 2.4) * 0.7)
    ctx.scale(s.size * 0.0042, s.size * 0.0042)
    ctx.globalAlpha = Math.min(1, (1 - f) * 4)
    ctx.fillStyle = '#efe7e4'
    ctx.beginPath()
    ctx.moveTo(-24, 0)
    ctx.quadraticCurveTo(-6, -12, 24, -2)
    ctx.quadraticCurveTo(-4, 11, -24, 0)
    ctx.fill()
    ctx.strokeStyle = '#8f8590'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-34, 1)
    ctx.quadraticCurveTo(0, -3, 20, -2)
    ctx.stroke()
    ctx.restore()
  }
}

/** In front of the balloon. `age` is in (possibly slowed) seconds since landing. */
export function drawFront(ctx: Ctx, kind: Reaction, age: number, s: Stage): void {
  if (age > 5) return
  const rng = seededRng(kind)
  const cy = s.y - s.size * 0.62
  ctx.save()
  switch (kind) {
    case 'pigeon':
      pigeon(ctx, age, s)
      break
    case 'kite': {
      // Paper scraps and ribbon, thrown up and left to flutter.
      for (let i = 0; i < 26; i++) {
        const a = rng() * Math.PI * 2
        const r = s.size * (0.35 + rng() * 0.45) * easeOut(age / 0.9)
        const x = s.x + Math.cos(a) * r + Math.sin(age * 3 + i) * 7
        const y = cy + Math.sin(a) * r * 0.85 + age * age * s.size * 0.07
        const k = s.size * (0.014 + rng() * 0.016)
        ctx.globalAlpha = clamp(2.8 - age) * clamp(age * 8)
        ctx.fillStyle = ['#f0806a', '#fff1dc', '#f5b45e', '#d95f4a'][i % 4]!
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(a + age * (2 + rng() * 2))
        ctx.scale(Math.cos(age * 5 + i), 1)
        ctx.beginPath()
        ctx.moveTo(0, -k * 1.4)
        ctx.lineTo(k, -k * 0.2)
        ctx.lineTo(0, k * 1.5)
        ctx.lineTo(-k, -k * 0.2)
        ctx.fill()
        ctx.restore()
      }
      break
    }
    case 'cloudbreaker':
      // Cloud bursting open around the basket.
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + rng() * 0.3
        const r = s.size * (0.16 + (0.5 + rng() * 0.22) * easeOut(age / 1.1))
        softDot(ctx, s.x + Math.cos(a) * r, s.y - s.size * 0.18 + Math.sin(a) * r * 0.42,
          s.size * (0.13 + rng() * 0.09) * (1 + age * 0.35), '255 252 246', 1 * clamp(1 - age / 1.9) * clamp(age * 9))
      }
      break
    case 'jetstream':
      ctx.lineCap = 'round'
      for (let i = 0; i < 16; i++) {
        const start = rng() * 0.7
        const p = (age - start) / (0.7 + rng() * 0.3)
        const y = cy + (rng() - 0.42) * s.size * 1.15
        const bend = (rng() - 0.5) * s.size * 0.3
        const width = 1.5 + rng() * 5
        if (p <= 0 || p >= 1.4) continue
        const x1 = -0.2 * s.w + p * 1.4 * s.w
        const x0 = x1 - s.w * 0.42
        const g = ctx.createLinearGradient(x0, 0, x1, 0)
        g.addColorStop(0, 'rgb(47 168 160 / 0)')
        g.addColorStop(0.75, 'rgb(96 214 200 / 0.75)')
        g.addColorStop(1, 'rgb(240 255 250 / 0.95)')
        ctx.strokeStyle = g
        ctx.lineWidth = width
        ctx.beginPath()
        ctx.moveTo(x0, y)
        ctx.bezierCurveTo(x0 + s.w * 0.15, y + bend, x1 - s.w * 0.15, y - bend, x1, y)
        ctx.stroke()
      }
      break
    case 'aurora':
      for (let i = 0; i < 34; i++) {
        const p = (age * (0.16 + rng() * 0.14) + rng()) % 1
        const x = rng() * s.w + Math.sin(age + i) * 14
        stampGlow(ctx, white, x, s.h * (1.02 - p), 5 + rng() * 9, auroraFlood(kind, age) * Math.sin(p * Math.PI) * (0.4 + rng() * 0.6))
      }
      break
    case 'outOfThisWorld':
      for (let i = 0; i < 60; i++) {
        const a = rng() * Math.PI * 2
        const r = s.size * (0.34 + (0.1 + rng() * 1.05) * easeOut(age / 1.5)) + age * 12
        const x = s.x + Math.cos(a) * r
        const y = cy + Math.sin(a) * r
        const alpha = clamp(age * 8) * clamp((3.6 - age) / 1.6) * (0.55 + 0.45 * Math.sin(age * 9 + i))
        const k = s.size * (0.008 + rng() ** 2 * 0.03)
        stampGlow(ctx, gold, x, y, k * 3.4, alpha * 0.7)
        ctx.globalAlpha = Math.max(0, alpha)
        ctx.fillStyle = i % 3 ? '#ffe9a8' : '#fffdf2'
        starShape(ctx, x, y, k, a + age)
        ctx.globalAlpha = 1
      }
      break
    case 'turbulence':
      ctx.lineCap = 'round'
      for (let i = 0; i < 9; i++) {
        const p = (age - rng() * 0.6) / 0.8
        const y = cy + (rng() - 0.3) * s.size
        const x = s.x + s.size * (0.75 - p * 1.4)
        const len = s.size * (0.16 + rng() * 0.2)
        if (p <= 0 || p >= 1) continue
        ctx.strokeStyle = `rgb(236 232 244 / ${0.85 * Math.sin(p * Math.PI)})`
        ctx.lineWidth = s.size * 0.009
        ctx.beginPath()
        ctx.moveTo(x + len, y)
        ctx.quadraticCurveTo(x + len * 0.4, y - len * 0.12, x, y)
        ctx.arc(x, y - len * 0.16, len * 0.16, Math.PI / 2, Math.PI * 1.6)
        ctx.stroke()
      }
      for (let i = 0; i < 12; i++) {
        const a = rng() * Math.PI * 2
        const r = s.size * (0.25 + 0.35 * easeOut(age / 1.2))
        softDot(ctx, s.x + Math.cos(a) * r, cy + Math.sin(a) * r, s.size * (0.07 + rng() * 0.07), '168 160 182',
          0.7 * clamp(1 - age / 1.7) * clamp(age * 8))
      }
  }
  ctx.restore()
}

/** Air rushing past, and sparks from the burner, while climbing. */
export function drawRush(ctx: Ctx, t: number, speed: number, s: Stage, night: number): void {
  if (speed <= 0.02) return
  const rng = seededRng('rush')
  ctx.save()
  ctx.lineCap = 'round'
  const tone = night > 0.5 ? '190 210 255' : '255 255 255'
  for (let i = 0; i < 26; i++) {
    const x = rng() * s.w
    const pace = 1.6 + rng() * 2.2
    const len = s.h * (0.05 + rng() * 0.13) * speed
    const y = ((rng() + t * pace) % 1.3) * s.h - s.h * 0.15
    ctx.strokeStyle = `rgb(${tone} / ${0.42 * speed * rng()})`
    ctx.lineWidth = 1 + rng() * 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y + len)
    ctx.stroke()
  }
  ctx.restore()
  for (let i = 0; i < 14; i++) {
    const p = (t * (1.1 + rng()) + rng()) % 1
    const x = s.x + (rng() - 0.5) * s.size * 0.16 + Math.sin(t * 8 + i) * s.size * 0.02
    stampGlow(ctx, gold, x, s.y - s.size * 0.34 + p * s.size * 0.75, s.size * 0.02, speed * (1 - p))
  }
}
