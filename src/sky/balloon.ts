import { seededRng } from '../game/rng.ts'
import { hex } from './colour.ts'
import { drawPanda, drawTail, type Reaction } from './panda.ts'
import { glowSprite, makeSprite, stampGlow, type Ctx, type Sprite } from './sprites.ts'

/*
 * Units: the envelope is 1 wide and centred on 0,0. Its mouth is at MOUTH, the
 * basket spans RIM to FLOOR. Everything scales from there.
 */
const MOUTH = 0.64
const RIM = 1.0
const FLOOR = 1.27
const TOP = -0.5
/** Total height in envelope widths. */
const HEIGHT = FLOOR - TOP

/** Half-width of the envelope at each height: a dome, then a curve into the mouth. */
const PROFILE = (() => {
  const points: [number, number][] = []
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * (Math.PI / 2)
    points.push([TOP + (1 - Math.cos(a)) * 0.53, Math.sin(a) * 0.5])
  }
  for (let i = 1; i <= 24; i++) {
    const t = i / 24
    const b = (p0: number, p1: number, p2: number, p3: number) =>
      (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3
    points.push([b(0.03, 0.27, 0.44, MOUTH), b(0.5, 0.5, 0.2, 0.125)])
  }
  return points
})()

function halfWidth(y: number): number {
  const i = PROFILE.findIndex(([py]) => py >= y)
  if (i <= 0) return i < 0 ? 0.125 : 0
  const [y0, w0] = PROFILE[i - 1]!
  const [y1, w1] = PROFILE[i]!
  return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0)
}

function outline(ctx: Ctx): void {
  ctx.beginPath()
  for (const [y, w] of PROFILE) ctx.lineTo(w, y)
  ctx.quadraticCurveTo(0, MOUTH + 0.035, -0.125, MOUTH)
  for (const [y, w] of [...PROFILE].reverse()) ctx.lineTo(-w, y)
  ctx.closePath()
}

const CLOTH = ['#c8553d', '#f4e3c1', '#3f8c8a', '#e8a93c', '#3d4c7d', '#e59c8a', '#8db28a']
const THREAD = ['#f9dfb8', '#c8553d', '#f4e3c1', '#a8472f', '#e8a93c', '#fbeedb', '#3d6b5c']
const GORES = 8
const ROWS = [TOP, -0.33, -0.16, 0.02, 0.2, 0.38, MOUTH + 0.04]

/** A point on the cloth: `g` runs across the gores, `y` down them. */
function onCloth(g: number, y: number): [number, number] {
  const a = (g / GORES - 0.5) * Math.PI
  // Seams bow downward, as if seen from slightly below.
  const bow = Math.cos(a) * 0.045 * Math.sin(((y - TOP) / (MOUTH - TOP)) * Math.PI)
  return [Math.sin(a) * halfWidth(y), y + bow]
}

function drawEnvelope(ctx: Ctx): void {
  const rng = seededRng('patchwork')
  outline(ctx)
  ctx.clip()
  for (let r = 0; r < ROWS.length - 1; r++) {
    for (let g = 0; g < GORES; g++) {
      const y0 = ROWS[r]!
      const y1 = ROWS[r + 1]!
      const k = (g * 2 + r * 3) % CLOTH.length
      ctx.save()
      ctx.beginPath()
      for (let i = 0; i <= 6; i++) ctx.lineTo(...onCloth(g - 0.01, y0 + ((y1 - y0) * i) / 6))
      for (let i = 6; i >= 0; i--) ctx.lineTo(...onCloth(g + 1.01, y0 + ((y1 - y0) * i) / 6))
      ctx.closePath()
      ctx.fillStyle = CLOTH[k]!
      ctx.fill()
      ctx.clip()
      ctx.fillStyle = ctx.strokeStyle = THREAD[k]!
      ctx.globalAlpha = 0.6
      const at = (u: number, v: number) => onCloth(g + u, y0 + (y1 - y0) * v)
      const line = (u0: number, v0: number, u1: number, v1: number, width: number) => {
        ctx.lineWidth = width
        ctx.beginPath()
        ctx.moveTo(...at(u0, v0))
        ctx.lineTo(...at(u1, v1))
        ctx.stroke()
      }
      switch (Math.floor(rng() * 5)) {
        case 0: // spots
          for (let u = 0.2; u < 1; u += 0.3)
            for (let v = 0.16; v < 1; v += 0.28) {
              const [x, y] = at(u, v)
              ctx.beginPath()
              ctx.ellipse(x, y, 0.0105 * Math.cos((((g + u) / GORES) - 0.5) * 3) + 0.002, 0.012, 0, 0, 7)
              ctx.fill()
            }
          break
        case 1: // stripes
          for (let v = 0.12; v < 1; v += 0.2) line(0, v, 1, v, 0.011)
          break
        case 2: // gingham
          ctx.globalAlpha = 0.32
          for (let v = 0.14; v < 1; v += 0.28) line(0, v, 1, v, 0.02)
          for (let u = 0.18; u < 1; u += 0.32) line(u, 0, u, 1, 0.018)
          break
        case 3: // flowers
          for (const [u, v] of [[0.3, 0.28], [0.7, 0.68]] as const) {
            const [x, y] = at(u, v)
            for (let p = 0; p < 5; p++) {
              ctx.beginPath()
              ctx.arc(x + Math.cos(p * 1.257) * 0.014, y + Math.sin(p * 1.257) * 0.014, 0.0095, 0, 7)
              ctx.fill()
            }
          }
      }
      ctx.restore()
    }
  }
  // Seams: a dark crease with a running stitch beside it.
  const seam = (points: [number, number][]) => {
    for (const [dash, width, colour] of [[[], 0.006, 'rgb(60 30 50 / 0.4)'], [[0.014, 0.011], 0.0045, 'rgb(255 244 220 / 0.85)']] as const) {
      ctx.setLineDash([...dash])
      ctx.lineWidth = width
      ctx.strokeStyle = colour
      ctx.beginPath()
      for (const [x, y] of points) ctx.lineTo(x + (dash.length ? 0.008 : 0), y + (dash.length ? 0.008 : 0))
      ctx.stroke()
    }
    ctx.setLineDash([])
  }
  for (let g = 1; g < GORES; g++) seam(Array.from({ length: 30 }, (_, i) => onCloth(g, TOP + (i / 29) * (MOUTH + 0.04 - TOP))))
  for (const y of ROWS.slice(1, -1)) seam(Array.from({ length: 33 }, (_, i) => onCloth((i / 32) * GORES, y)))

  const shade = ctx.createRadialGradient(-0.2, -0.22, 0.05, -0.05, -0.05, 0.72)
  shade.addColorStop(0, 'rgb(255 246 220 / 0.42)')
  shade.addColorStop(0.35, 'rgb(255 240 210 / 0.06)')
  shade.addColorStop(0.62, 'rgb(70 30 80 / 0.12)')
  shade.addColorStop(1, 'rgb(50 20 75 / 0.62)')
  ctx.fillStyle = shade
  ctx.fillRect(-0.6, -0.6, 1.2, 1.4)
  const mouth = ctx.createLinearGradient(0, 0.4, 0, MOUTH + 0.03)
  mouth.addColorStop(0, 'rgb(60 25 60 / 0)')
  mouth.addColorStop(1, 'rgb(60 25 60 / 0.4)')
  ctx.fillStyle = mouth
  ctx.fillRect(-0.4, 0.4, 0.8, 0.3)
}

const BASKET_W = 0.5

function basketPath(ctx: Ctx): void {
  ctx.beginPath()
  ctx.moveTo(-BASKET_W / 2, RIM)
  ctx.lineTo(BASKET_W / 2, RIM)
  ctx.quadraticCurveTo(BASKET_W * 0.47, FLOOR, BASKET_W * 0.36, FLOOR)
  ctx.lineTo(-BASKET_W * 0.36, FLOOR)
  ctx.quadraticCurveTo(-BASKET_W * 0.47, FLOOR, -BASKET_W / 2, RIM)
  ctx.closePath()
}

function drawBasket(ctx: Ctx): void {
  ctx.save()
  basketPath(ctx)
  ctx.clip()
  ctx.fillStyle = '#a8713a'
  ctx.fillRect(-0.4, 0.9, 0.8, 0.5)
  const rows = 8
  for (let r = 0; r < rows; r++) {
    for (let c = -7; c <= 7; c++) {
      const x = c * 0.044 + (r % 2 ? 0.022 : 0)
      const y = RIM + 0.02 + (r * (FLOOR - RIM)) / rows
      ctx.fillStyle = (c + r) % 3 ? '#d29a55' : '#e0b06c'
      ctx.beginPath()
      ctx.ellipse(x, y + 0.012, 0.021, 0.0135, 0, 0, 7)
      ctx.fill()
      ctx.fillStyle = 'rgb(90 45 25 / 0.28)'
      ctx.fillRect(x - 0.016, y + 0.02, 0.032, 0.004)
    }
  }
  const g = ctx.createLinearGradient(-BASKET_W / 2, 0, BASKET_W / 2, 0)
  g.addColorStop(0, 'rgb(255 236 190 / 0.22)')
  g.addColorStop(0.45, 'rgb(90 40 40 / 0)')
  g.addColorStop(1, 'rgb(70 25 55 / 0.5)')
  ctx.fillStyle = g
  ctx.fillRect(-0.4, 0.9, 0.8, 0.5)
  ctx.restore()
  ctx.fillStyle = '#7a4527'
  ctx.beginPath()
  ctx.roundRect(-BASKET_W / 2 - 0.018, RIM - 0.022, BASKET_W + 0.036, 0.042, 0.02)
  ctx.fill()
  ctx.fillStyle = 'rgb(255 220 170 / 0.35)'
  ctx.fillRect(-BASKET_W / 2, RIM - 0.016, BASKET_W * 0.7, 0.008)
}

export interface BalloonArt { envelope: Sprite; night: Sprite; basket: Sprite; unit: number }

const EDGE = 0.02
const BOX = { x: -0.5 - EDGE, y: TOP - EDGE, w: 1 + EDGE * 2, h: MOUTH + 0.04 - TOP + EDGE * 2 }
const BASKET_BOX = { x: -0.3, y: RIM - 0.03, w: 0.6, h: FLOOR - RIM + 0.04 }

/** Prepares the balloon for a given total height in CSS pixels. */
export function makeBalloon(size: number, scale: number): BalloonArt {
  const unit = size / HEIGHT
  const part = (box: typeof BOX, draw: (ctx: Ctx) => void) =>
    makeSprite(box.w * unit, box.h * unit, scale, (ctx) => {
      ctx.scale(unit, unit)
      ctx.translate(-box.x, -box.y)
      draw(ctx)
    })
  return {
    unit,
    envelope: part(BOX, drawEnvelope),
    night: part(BOX, (ctx) => {
      outline(ctx)
      ctx.fillStyle = '#0d1440'
      ctx.fill()
    }),
    basket: part(BASKET_BOX, drawBasket),
  }
}

const fire = glowSprite(hex('#ffb04a'))

export interface BalloonPose {
  /** Wanted height in pixels. May differ from the art's while resizing. */
  size: number
  /** Lean in radians. */
  tilt: number
  /** Burner flame, 0 to 1. */
  burn: number
  /** How dark the surroundings are, 0 to 1. */
  night: number
  helmet: number
  reaction: Reaction | null
  t: number
}

/** Draws the balloon with the bottom of its basket at x, y. */
export function drawBalloon(ctx: Ctx, art: BalloonArt, x: number, y: number, pose: BalloonPose): void {
  const { burn, night, t } = pose
  const s = pose.size / HEIGHT
  const stamp = (sprite: Sprite, box: typeof BOX) => ctx.drawImage(sprite.image, box.x, box.y, box.w, box.h)
  const flicker = 0.88 + 0.12 * Math.sin(t * 41) * Math.sin(t * 23)
  ctx.save()
  ctx.translate(x, y - FLOOR * s)
  ctx.rotate(pose.tilt)
  ctx.scale(s, s)

  stampGlow(ctx, fire, 0, 0.1, 0.95, burn * 0.28 * flicker)
  ctx.save()
  // The envelope swells a touch as hot air rushes in.
  ctx.scale(1 + burn * 0.012, 1 + burn * 0.006)
  stamp(art.envelope, BOX)
  ctx.globalAlpha = night * 0.34
  stamp(art.night, BOX)
  ctx.globalAlpha = 1
  stampGlow(ctx, fire, 0, 0.42, 0.42, (0.1 + night * 0.12 + burn * 0.5) * flicker)
  ctx.restore()

  ctx.lineCap = 'round'
  ctx.strokeStyle = '#6d4a3a'
  ctx.lineWidth = 0.008
  ctx.beginPath()
  for (const k of [-1, 1]) {
    ctx.moveTo(k * 0.12, MOUTH)
    ctx.lineTo(k * (BASKET_W / 2 - 0.012), RIM)
    ctx.moveTo(k * 0.05, MOUTH + 0.015)
    ctx.lineTo(k * (BASKET_W / 2 - 0.09), RIM)
  }
  ctx.stroke()

  // Burner: a brass frame, then the flame reaching into the mouth.
  ctx.strokeStyle = '#8a6a3c'
  ctx.lineWidth = 0.013
  ctx.beginPath()
  ctx.moveTo(-0.15, 0.695)
  ctx.lineTo(0.15, 0.695)
  ctx.stroke()
  ctx.fillStyle = '#c79b50'
  ctx.beginPath()
  ctx.roundRect(-0.034, 0.66, 0.068, 0.04, 0.01)
  ctx.fill()
  const tall = (0.028 + burn * 0.3) * flicker
  for (const [w, h, colour] of [[0.052, 1, '#ff8a35'], [0.034, 0.78, '#ffc650'], [0.017, 0.5, '#fffbe4']] as const) {
    const fw = w * (0.45 + burn * 0.55)
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(-fw, 0.66)
    ctx.quadraticCurveTo(-fw * 1.1, 0.66 - tall * h * 0.5, Math.sin(t * 17) * 0.008, 0.66 - tall * h)
    ctx.quadraticCurveTo(fw * 1.1, 0.66 - tall * h * 0.5, fw, 0.66)
    ctx.fill()
  }
  stampGlow(ctx, fire, 0, 0.66, 0.3, (0.12 + burn * 0.7) * flicker)

  const head = 0.108
  ctx.save()
  ctx.translate(0, RIM - head * 1.42)
  drawPanda(ctx, head, { reaction: pose.reaction, burning: burn, helmet: pose.helmet, t })
  ctx.restore()
  stamp(art.basket, BASKET_BOX)
  // Paws rest on the rim, in front of the basket.
  if (pose.reaction !== 'jetstream' && pose.reaction !== 'outOfThisWorld') {
    ctx.fillStyle = '#3b2430'
    for (const k of pose.reaction === 'cloudbreaker' ? [-1] : [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(k * head, RIM - 0.008, 0.027, 0.021, 0, 0, 7)
      ctx.fill()
    }
  }
  ctx.save()
  ctx.translate(BASKET_W * 0.33, RIM - 0.01)
  drawTail(ctx, head, t)
  ctx.restore()
  ctx.restore()
}
