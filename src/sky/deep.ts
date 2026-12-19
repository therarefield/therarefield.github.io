import { placeIndex, placeNumber, type BodyKind } from '../game/places.ts'
import { seededRng, type Rng } from '../game/rng.ts'
import { css, hex, mix, type Rgb } from './colour.ts'
import { fade } from './palette.ts'
import { makeSprite, type Ctx, type Sprite } from './sprites.ts'

/** How fast far-off worlds slide by, next to the balloon's own speed. */
const DEPTH = 0.11
/** A world passes the balloon this far into its place. */
const PASSES_AT = 15_000

interface Look {
  /** Dark to light across the bands or ground. */
  colours: string[]
  bands?: number
  craters?: number
  ring?: { colours: string[]; tilt: number; inner: number; outer: number }
  caps?: boolean
  spot?: string
}

const LOOKS: Partial<Record<BodyKind, Look>> = {
  moon: { colours: ['#b9b2b8', '#d9d2cf', '#f1ebdf'], craters: 26 },
  mars: { colours: ['#a8492f', '#cf6b43', '#e8976a'], craters: 9, caps: true },
  jupiter: { colours: ['#b8764e', '#e7c69c', '#f6e6c8', '#cf9468', '#ead0ab'], bands: 13, spot: '#c4553a' },
  saturn: {
    colours: ['#c79a5c', '#ecd096', '#f7e6bd', '#dcb577'], bands: 10,
    ring: { colours: ['#8f744f', '#e3c894', '#f6e7c4', '#b8986a'], tilt: -0.32, inner: 1.28, outer: 2.1 },
  },
  uranus: {
    colours: ['#7fc4c4', '#a9e0dc', '#c9f0e8'], bands: 4,
    ring: { colours: ['#a8c9d0', '#d8ecec'], tilt: 1.25, inner: 1.55, outer: 1.66 },
  },
  neptune: { colours: ['#2d4fa8', '#4a78d0', '#79a6ea'], bands: 7, spot: '#23397f' },
}

/** Deep space mixes its own paints: ground, light and ring. */
const PAINTS = [
  ['#7d3f6b', '#b5668f', '#eab0b8'], ['#2f6b66', '#5aa893', '#c2e3b8'], ['#8a4a2c', '#d08a48', '#f5cf8c'],
  ['#3d3f8c', '#6f78c8', '#b9c2f2'], ['#8f3b3b', '#d4705c', '#f7bf9a'], ['#4f6a38', '#93ab58', '#e4e0a0'],
  ['#2b5c80', '#58a0b8', '#c8ecdf'],
]
const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!

function inventLook(kind: BodyKind, rng: Rng): Look {
  const colours = pick(rng, PAINTS)
  const tilt = (rng() - 0.5) * 1.4
  const ring = { colours: pick(rng, PAINTS), tilt, inner: 1.3 + rng() * 0.15, outer: 1.7 + rng() * 0.5 }
  if (kind === 'rocky') return { colours, craters: 8 + Math.floor(rng() * 14), caps: rng() < 0.4 }
  const look: Look = { colours, bands: 5 + Math.floor(rng() * 9) }
  if (kind === 'ringed') look.ring = ring
  if (rng() < 0.5) look.spot = pick(rng, PAINTS)[0]!
  return look
}

/** A painted world, lit from the upper left like everything else. */
function drawWorld(ctx: Ctx, r: number, look: Look, rng: Rng): void {
  const paints = look.colours.map((c) => hex(c))
  const light = paints.at(-1)!
  const halo = ctx.createRadialGradient(0, 0, r * 0.95, 0, 0, r * 1.22)
  halo.addColorStop(0, css(light, 0.3))
  halo.addColorStop(1, css(light, 0))
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, r * 1.22, 0, 7)
  ctx.fill()

  const ring = (front: boolean) => {
    if (!look.ring) return
    const { colours, tilt, inner, outer } = look.ring
    ctx.save()
    ctx.rotate(tilt)
    ctx.beginPath()
    ctx.rect(-r * 3, front ? 0 : -r * 3, r * 6, r * 3)
    ctx.clip()
    const lanes = Math.max(2, Math.round((outer - inner) * 16))
    for (let i = 0; i < lanes; i++) {
      const u = (i + 0.5) / lanes
      const rr = r * (inner + (outer - inner) * u)
      ctx.strokeStyle = css(hex(colours[i % colours.length]!), i % 5 === 3 ? 0.25 : 0.85)
      ctx.lineWidth = (r * (outer - inner)) / lanes + 0.6
      ctx.beginPath()
      ctx.ellipse(0, 0, rr, rr * 0.27, 0, 0, 7)
      ctx.stroke()
    }
    ctx.restore()
  }
  ring(false)

  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, 7)
  ctx.clip()
  ctx.fillStyle = css(paints[Math.floor(paints.length / 2)]!)
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.save()
  ctx.rotate(look.ring ? look.ring.tilt : -0.2)
  if (look.bands) {
    // Brushed belts with a wandering edge.
    const tall = (r * 2) / look.bands
    for (let i = 0; i <= look.bands; i++) {
      const y = -r + i * tall
      const [a, b] = [rng() * 7, 1.5 + rng() * 3]
      const wave = (x: number) => Math.sin((x / r) * b + a) * tall * 0.22
      ctx.fillStyle = css(paints[i % paints.length]!, 0.9)
      ctx.beginPath()
      for (let x = -r; x <= r; x += r / 12) ctx.lineTo(x, y + wave(x))
      for (let x = r; x >= -r; x -= r / 12) ctx.lineTo(x, y + tall * (0.6 + rng() * 0.16) + wave(x + r * 0.2))
      ctx.fill()
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = css(pick(rng, paints), 0.35)
      ctx.beginPath()
      ctx.ellipse((rng() - 0.5) * r * 2, (rng() - 0.5) * r * 2, r * (0.06 + rng() * 0.22), r * 0.014, 0, 0, 7)
      ctx.fill()
    }
  } else {
    for (let i = 0; i < 22; i++) {
      const [x, y, s] = [(rng() - 0.5) * r * 2, (rng() - 0.5) * r * 2, r * (0.15 + rng() * 0.35)]
      const g = ctx.createRadialGradient(x, y, 0, x, y, s)
      const c = pick(rng, paints)
      g.addColorStop(0, css(c, 0.55))
      g.addColorStop(1, css(c, 0))
      ctx.fillStyle = g
      ctx.fillRect(x - s, y - s, s * 2, s * 2)
    }
  }
  if (look.spot) {
    ctx.fillStyle = css(light, 0.7)
    ctx.beginPath()
    ctx.ellipse(r * 0.25, r * 0.36, r * 0.27, r * 0.155, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = look.spot
    ctx.beginPath()
    ctx.ellipse(r * 0.25, r * 0.36, r * 0.21, r * 0.11, 0, 0, 7)
    ctx.fill()
  }
  for (let i = 0; i < (look.craters ?? 0); i++) {
    const a = rng() * 7
    const d = Math.sqrt(rng()) * 0.92
    const s = r * (0.03 + rng() ** 2 * 0.13)
    ctx.save()
    ctx.translate(Math.cos(a) * d * r, Math.sin(a) * d * r)
    ctx.rotate(a)
    // Squashed toward the rim, as on a ball.
    ctx.scale(Math.sqrt(1 - d * d) * 0.85 + 0.15, 1)
    ctx.fillStyle = css(light, 0.75)
    ctx.beginPath()
    ctx.arc(0, 0, s * 1.14, 0, 7)
    ctx.fill()
    ctx.fillStyle = css(mix(paints[0]!, [60, 40, 70], 0.25), 0.8)
    ctx.beginPath()
    ctx.arc(0, 0, s, 0, 7)
    ctx.fill()
    ctx.fillStyle = css(paints[0]!, 0.7)
    ctx.beginPath()
    ctx.arc(s * 0.14, s * 0.14, s * 0.8, 0, 7)
    ctx.fill()
    ctx.restore()
  }
  if (look.caps) {
    ctx.fillStyle = 'rgb(255 248 238 / 0.9)'
    for (const [y, s] of [[-1, 0.34], [1.02, 0.24]] as const) {
      ctx.beginPath()
      ctx.ellipse(0, y * r, s * r * 1.5, s * r * 0.55, 0, 0, 7)
      ctx.fill()
    }
  }
  ctx.restore()
  // Night side, then a warm kiss of sun.
  const shade = ctx.createRadialGradient(-r * 0.5, -r * 0.55, r * 0.35, -r * 0.3, -r * 0.35, r * 1.5)
  shade.addColorStop(0, 'rgb(20 12 50 / 0)')
  shade.addColorStop(0.5, 'rgb(20 12 50 / 0.32)')
  shade.addColorStop(1, 'rgb(8 6 28 / 0.93)')
  ctx.fillStyle = shade
  ctx.fillRect(-r, -r, r * 2, r * 2)
  const sun = ctx.createRadialGradient(-r * 0.5, -r * 0.55, 0, -r * 0.5, -r * 0.55, r * 0.8)
  sun.addColorStop(0, 'rgb(255 244 214 / 0.42)')
  sun.addColorStop(1, 'rgb(255 244 214 / 0)')
  ctx.fillStyle = sun
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.restore()
  ring(true)
}

function dab(ctx: Ctx, x: number, y: number, r: number, c: Rgb, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, css(c, alpha))
  g.addColorStop(0.5, css(c, alpha * 0.45))
  g.addColorStop(1, css(c, 0))
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

const sparkle = (ctx: Ctx, x: number, y: number, r: number, c: Rgb) => {
  dab(ctx, x, y, r * 5, c, 0.5)
  ctx.fillStyle = '#fffdf4'
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const k = i % 2 ? r * 0.35 : r * 1.7
    ctx.lineTo(x + Math.cos((i * Math.PI) / 4) * k, y + Math.sin((i * Math.PI) / 4) * k)
  }
  ctx.fill()
}

/** Billows strung along a few curling threads, with dark dust and young stars. */
function drawNebula(ctx: Ctx, r: number, paints: Rgb[], rng: Rng): void {
  ctx.globalCompositeOperation = 'lighter'
  for (let thread = 0; thread < 5; thread++) {
    let [x, y, a] = [(rng() - 0.5) * r * 0.5, (rng() - 0.5) * r * 0.4, rng() * 7]
    const bend = (rng() - 0.5) * 0.5
    for (let i = 0; i < 18; i++) {
      const s = r * (0.16 + rng() * 0.2) * (1 - i / 30)
      const room = Math.max(0, 1 - Math.hypot(x, y) / (r * 0.82))
      dab(ctx, x, y, s, paints[(thread + (i > 9 ? 1 : 0)) % paints.length]!, 0.2 * Math.min(1, room * 2.5))
      a += bend + (rng() - 0.5) * 0.7
      x += Math.cos(a) * s * 0.36
      y += Math.sin(a) * s * 0.36
    }
  }
  dab(ctx, 0, 0, r * 0.55, paints.at(-1)!, 0.22)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 14; i++) dab(ctx, (rng() - 0.5) * r, (rng() - 0.5) * r * 0.9, r * (0.06 + rng() * 0.13), [0, 0, 0], 0.4)
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 12; i++) sparkle(ctx, (rng() - 0.5) * r * 1.2, (rng() - 0.5) * r * 1.1, r * (0.006 + rng() ** 3 * 0.013), paints.at(-1)!)
}

function drawSpiral(ctx: Ctx, r: number, paints: Rgb[], rng: Rng): void {
  ctx.globalCompositeOperation = 'lighter'
  ctx.rotate((rng() - 0.5) * 1.6)
  ctx.scale(1, 0.42 + rng() * 0.3)
  const arms = 2 + Math.floor(rng() * 2)
  const twist = 4 + rng() * 2.4
  dab(ctx, 0, 0, r * 0.9, paints[1]!, 0.16)
  for (let i = 0; i < 620; i++) {
    const u = rng() ** 0.8
    const a = (i % arms) * ((Math.PI * 2) / arms) + u * twist + (rng() - 0.5) * (0.75 - u * 0.35)
    const d = r * (0.06 + u * 0.88)
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d]
    if (i % 4 === 0) dab(ctx, x, y, r * (0.05 + rng() * 0.07), paints[i % 8 ? 1 : 0]!, 0.22 * (1.1 - u))
    ctx.fillStyle = css(mix(paints[2]!, [255, 255, 255], rng() * 0.7), 0.25 + rng() * 0.6)
    ctx.beginPath()
    ctx.arc(x, y, 0.4 + rng() ** 3 * r * 0.009, 0, 7)
    ctx.fill()
  }
  dab(ctx, 0, 0, r * 0.34, [255, 232, 184], 0.9)
  dab(ctx, 0, 0, r * 0.13, [255, 250, 232], 1)
}

function drawCluster(ctx: Ctx, r: number, paints: Rgb[], rng: Rng): void {
  ctx.globalCompositeOperation = 'lighter'
  dab(ctx, 0, 0, r * 0.8, paints[1]!, 0.3)
  for (let i = 0; i < 170; i++) {
    const [a, d] = [rng() * 7, r * 0.85 * rng() ** 1.5]
    const s = r * (0.004 + rng() ** 5 * 0.024)
    const c = mix(pick(rng, paints), [255, 246, 226], 0.55)
    if (s > r * 0.011) sparkle(ctx, Math.cos(a) * d, Math.sin(a) * d, s, c)
    else {
      ctx.fillStyle = css(c, 0.5 + rng() * 0.5)
      ctx.beginPath()
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, 7)
      ctx.fill()
    }
  }
}

/** Two suns, with a ribbon of fire drawn between them. */
function drawTwinStars(ctx: Ctx, r: number, rng: Rng): void {
  ctx.globalCompositeOperation = 'lighter'
  ctx.rotate(rng() * 7)
  const [a, b]: [Rgb, Rgb] = rng() < 0.5 ? [hex('#ff9a4a'), hex('#9cc8ff')] : [hex('#ff6f5c'), hex('#ffe08a')]
  for (let i = 0; i <= 26; i++) {
    const u = i / 26
    dab(ctx, r * (-0.3 + u * 0.72), Math.sin(u * Math.PI) * r * 0.16, r * (0.1 - u * 0.065), mix(a, b, u), 0.3)
  }
  for (const [x, s, c] of [[-0.3, 0.25, a], [0.42, 0.1, b]] as const) {
    dab(ctx, x * r, 0, s * r * 2.3, c, 0.6)
    const g = ctx.createRadialGradient(x * r, 0, 0, x * r, 0, s * r)
    g.addColorStop(0, '#fffdf0')
    g.addColorStop(0.7, css(mix(c, [255, 255, 255], 0.45)))
    g.addColorStop(0.95, css(c))
    g.addColorStop(1, css(c, 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x * r, 0, s * r, 0, 7)
    ctx.fill()
  }
}

interface Body { sprite: Sprite; x: number; spin: number }

/** A home planet the size of a marble, for looking back at. */
const EARTH: Look = { colours: ['#2f7fb0', '#3f94b8', '#7cc0a0', '#dff3ee'], craters: 0 }

export class DeepSky {
  private readonly bodies = new Map<number, Body | null>()
  private readonly w: number
  private readonly h: number
  private readonly scale: number

  constructor(w: number, h: number, scale: number) {
    this.w = w
    this.h = h
    this.scale = scale
  }

  private paint(i: number): Body | null {
    const place = placeNumber(i)
    if (!place.body) return null
    const kind = place.body
    const rng = seededRng(`body${i}`)
    const base = Math.min(this.w * 0.62, this.h * 0.42, 360)
    const gauzy = kind === 'nebula' || kind === 'spiral' || kind === 'cluster' || kind === 'twinStars'
    const named = LOOKS[kind]
    const look = gauzy ? null : (named ?? inventLook(kind, rng))
    const vast = kind === 'nebula'
    const r = vast ? Math.max(this.w * 0.42, this.h * 0.46) : base * (gauzy ? 0.85 : named ? 0.42 : 0.26 + rng() * 0.2)
    // Room for rings and haloes.
    const box = r * (look?.ring ? look.ring.outer + 0.05 : gauzy ? 1.05 : 1.24)
    const paints = (place.name === 'Lantern Nebula' ? ['#b5432f', '#e08a3c', '#ffdc9a']
      : place.name === 'Thistle Nebula' ? ['#5a3fa8', '#b8569c', '#a8e0d0'] : pick(rng, PAINTS)).map(hex)
    const sprite = makeSprite(box * 2, box * 2, vast ? 0.6 : gauzy ? Math.min(1, this.scale) : this.scale, (ctx) => {
      ctx.translate(box, box)
      if (look) drawWorld(ctx, r, look, rng)
      else if (kind === 'nebula') drawNebula(ctx, r, paints, rng)
      else if (kind === 'spiral') drawSpiral(ctx, r, paints, rng)
      else if (kind === 'cluster') drawCluster(ctx, r, paints, rng)
      else drawTwinStars(ctx, r, rng)
      if (kind === 'moon') {
        // Earth, small and blue, off the Moon's shoulder.
        ctx.globalCompositeOperation = 'source-over'
        ctx.translate(-r * 0.98, r * 0.8)
        drawWorld(ctx, r * 0.15, EARTH, rng)
      }
    })
    // Alternate sides, peeking out from behind the balloon.
    const side = i % 2 ? 1 : -1
    const reach = vast ? 0.06 : this.w >= 900 ? 0.18 : 0.36
    const centre = this.w >= 900 ? 0.71 : 0.5
    return { sprite, x: this.w * (centre + side * (reach + rng() * 0.07)), spin: (rng() - 0.5) * 0.004 }
  }

  private body(i: number): Body | null {
    let body = this.bodies.get(i)
    if (body === undefined) this.bodies.set(i, (body = this.paint(i)))
    return body
  }

  /** Paints the next world while nothing is moving, so climbs never stutter. */
  prepare(altitude: number): void {
    const here = placeIndex(altitude)
    for (const i of this.bodies.keys()) if (Math.abs(i - here) > 3) this.bodies.delete(i)
    for (const i of [here, here + 1, here + 2]) {
      if (i < 5 || this.bodies.has(i)) continue
      this.body(i)
      return
    }
  }

  draw(ctx: Ctx, altitude: number, eye: number, t: number): void {
    if (altitude < 85_000) return
    const perMetre = (this.h / 6_000) * DEPTH
    const here = placeIndex(altitude)
    for (let i = here + 2; i >= here - 2; i--) {
      if (i < 5) continue
      const body = this.body(i)
      if (!body) continue
      const { sprite, x, spin } = body
      const y = eye - (placeNumber(i).at + PASSES_AT - altitude) * perMetre
      if (y < -sprite.h / 2 || y > this.h + sprite.h / 2) continue
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.sin(t * 0.1) * spin * 10)
      ctx.globalAlpha = fade(altitude, 85_000, 110_000)
      ctx.drawImage(sprite.image, -sprite.w / 2, -sprite.h / 2, sprite.w, sprite.h)
      ctx.restore()
    }
  }
}
