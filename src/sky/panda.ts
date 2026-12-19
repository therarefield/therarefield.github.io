import type { TierId } from '../game/types.ts'
import type { Ctx } from './sprites.ts'

export type Reaction = TierId | 'turbulence'

interface Face {
  eyes: 'open' | 'happy' | 'bored' | 'wide' | 'star' | 'squeezed'
  mouth: 'smile' | 'flat' | 'grin' | 'gasp' | 'wobble'
  arms: 'rim' | 'one' | 'up'
}
const CALM: Face = { eyes: 'open', mouth: 'smile', arms: 'rim' }
const FACES: Record<Reaction, Face> = {
  pigeon: { eyes: 'bored', mouth: 'flat', arms: 'rim' },
  kite: CALM,
  cloudbreaker: { eyes: 'happy', mouth: 'smile', arms: 'one' },
  jetstream: { eyes: 'happy', mouth: 'grin', arms: 'up' },
  aurora: { eyes: 'wide', mouth: 'gasp', arms: 'rim' },
  outOfThisWorld: { eyes: 'star', mouth: 'grin', arms: 'up' },
  turbulence: { eyes: 'squeezed', mouth: 'wobble', arms: 'rim' },
}

const FUR = '#c25a2e'
const FUR_DARK = '#8e3a1e'
const CREAM = '#fff1dc'
const SOOT = '#3b2430'

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0): void {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, 7)
  ctx.fill()
}

function star(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const k = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  ctx.fill()
}

function eye(ctx: Ctx, x: number, kind: Face['eyes'], blink: boolean): void {
  const y = -0.02
  ctx.strokeStyle = SOOT
  ctx.lineWidth = 0.09
  const curve = (dy: number) => {
    ctx.beginPath()
    ctx.moveTo(x - 0.16, y)
    ctx.quadraticCurveTo(x, y + dy, x + 0.16, y)
    ctx.stroke()
  }
  if (kind === 'happy') return curve(-0.28)
  if (kind === 'squeezed') {
    const s = Math.sign(x)
    ctx.beginPath()
    ctx.moveTo(x + s * 0.15, y - 0.14)
    ctx.lineTo(x - s * 0.13, y)
    ctx.lineTo(x + s * 0.15, y + 0.14)
    ctx.stroke()
    return
  }
  if (kind === 'star') {
    oval(ctx, x, y, 0.23, 0.24, SOOT)
    ctx.fillStyle = '#ffd766'
    return star(ctx, x, y, 0.2)
  }
  if (blink) return curve(0.1)
  const r = kind === 'wide' ? 0.22 : 0.165
  oval(ctx, x, y, r, r * 1.1, SOOT)
  oval(ctx, x - r * 0.3, y - r * 0.38, r * 0.36, r * 0.36, '#fff')
  if (kind === 'wide') oval(ctx, x + r * 0.35, y + r * 0.35, r * 0.2, r * 0.2, '#b8f5d4')
  if (kind === 'bored') {
    ctx.fillStyle = FUR
    ctx.fillRect(x - 0.22, y - 0.24, 0.44, 0.2)
    ctx.beginPath()
    ctx.moveTo(x - 0.2, y - 0.04)
    ctx.lineTo(x + 0.2, y - 0.04)
    ctx.stroke()
  }
}

function mouth(ctx: Ctx, kind: Face['mouth'], t: number): void {
  ctx.strokeStyle = SOOT
  ctx.lineWidth = 0.065
  ctx.beginPath()
  switch (kind) {
    case 'flat':
      ctx.moveTo(-0.13, 0.54)
      ctx.lineTo(0.15, 0.51)
      return ctx.stroke()
    case 'wobble':
      for (let x = -0.22; x <= 0.23; x += 0.04) ctx.lineTo(x, 0.54 + Math.sin(x * 26 + t * 14) * 0.035)
      return ctx.stroke()
    case 'smile':
      ctx.moveTo(-0.19, 0.46)
      ctx.quadraticCurveTo(-0.1, 0.58, 0, 0.47)
      ctx.quadraticCurveTo(0.1, 0.58, 0.19, 0.46)
      return ctx.stroke()
    case 'gasp':
      return oval(ctx, 0, 0.56, 0.1, 0.13, SOOT)
    case 'grin':
      ctx.moveTo(-0.24, 0.45)
      ctx.quadraticCurveTo(0, 0.5, 0.24, 0.45)
      ctx.quadraticCurveTo(0.17, 0.75, 0, 0.75)
      ctx.quadraticCurveTo(-0.17, 0.75, -0.24, 0.45)
      ctx.fillStyle = SOOT
      ctx.fill()
      oval(ctx, 0, 0.67, 0.11, 0.06, '#ef8a7c')
  }
}

/** Ringed tail, hung over the basket's edge. Drawn from its root. */
export function drawTail(ctx: Ctx, s: number, t: number): void {
  ctx.save()
  ctx.scale(s, s)
  const at = (u: number) => [
    u * 0.5 + Math.sin(t * 1.4 - u * 2) * 0.2 * u, -0.35 * Math.sin(u * 2.1) + u * u * 2.1,
  ] as const
  for (let i = 0; i <= 26; i++) {
    const u = i / 26
    const [x, y] = at(u)
    const r = 0.2 + Math.sin(u * Math.PI * 0.88) * 0.17
    oval(ctx, x, y, r, r, u > 0.93 ? SOOT : Math.floor(u * 9) % 2 ? FUR_DARK : '#dd8548')
  }
  ctx.restore()
}

export interface PandaPose { reaction: Reaction | null; burning: number; helmet: number; t: number }

/** The pilot, from the waist up. The origin is the centre of the head; `s` is its radius. */
export function drawPanda(ctx: Ctx, s: number, { reaction, burning, helmet, t }: PandaPose): void {
  const face = reaction ? FACES[reaction] : burning > 0.3 ? { ...CALM, eyes: 'happy' as const } : CALM
  const excited = face.arms === 'up'
  ctx.save()
  ctx.scale(s, s)
  if (excited) ctx.translate(0, -Math.abs(Math.sin(t * 8)) * 0.14)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Scarf ends stream behind.
  const flutter = (u: number, k: number) => Math.sin(t * (3 + burning * 7) - u * 4 + k) * 0.13 * u
  for (const [k, colour] of [[0.9, '#23666b'], [0, '#2f8689']] as const) {
    ctx.strokeStyle = colour
    ctx.lineWidth = 0.27
    ctx.beginPath()
    for (let u = 0; u <= 1.001; u += 0.1) ctx.lineTo(-0.5 - u * 1.25, 0.95 + k * 0.2 * u + u * 0.12 + flutter(u, k))
    ctx.stroke()
    ctx.strokeStyle = '#f0b64e'
    ctx.lineWidth = 0.07
    ctx.beginPath()
    for (const u of [0.72, 0.86]) {
      const y = 0.95 + k * 0.2 * u + u * 0.12 + flutter(u, k)
      ctx.moveTo(-0.5 - u * 1.25, y - 0.1)
      ctx.lineTo(-0.5 - u * 1.25, y + 0.1)
    }
    ctx.stroke()
  }

  oval(ctx, 0, 1.6, 0.72, 0.85, FUR)
  oval(ctx, 0, 1.75, 0.46, 0.75, SOOT)

  const arm = (side: number, up: boolean) => {
    ctx.strokeStyle = SOOT
    ctx.lineWidth = 0.34
    ctx.beginPath()
    ctx.moveTo(side * 0.58, 1.35)
    const wave = Math.sin(t * 9 + side) * 0.1
    const [x, y] = up ? [side * 1.42 + wave, 0.05] : [side * 1.0, 1.53]
    ctx.quadraticCurveTo(side * (up ? 1.25 : 1.05), 1.2, x, y)
    ctx.stroke()
    oval(ctx, x, y, 0.23, 0.2, SOOT)
    if (up) oval(ctx, x, y, 0.1, 0.09, '#a3675f')
  }
  arm(-1, excited)
  arm(1, face.arms !== 'rim')

  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * 0.82, -0.66)
    ctx.rotate(side * (0.62 + (reaction === 'pigeon' || reaction === 'turbulence' ? 0.45 : 0)))
    oval(ctx, 0, 0, 0.33, 0.42, CREAM)
    oval(ctx, 0, 0.05, 0.2, 0.28, FUR_DARK)
    ctx.restore()
  }
  const fur = ctx.createRadialGradient(-0.35, -0.5, 0.1, 0, 0, 1.25)
  fur.addColorStop(0, '#de7c42')
  fur.addColorStop(0.65, FUR)
  fur.addColorStop(1, '#a2441f')
  oval(ctx, 0, 0, 1.12, 0.9, fur)

  for (const side of [-1, 1]) {
    oval(ctx, side * 0.75, 0.27, 0.31, 0.34, CREAM, side * -0.3)
    oval(ctx, side * 0.44, -0.4, 0.17, 0.115, CREAM, side * 0.35)
    // The tear-stripe that makes it a red panda.
    ctx.strokeStyle = FUR_DARK
    ctx.lineWidth = 0.19
    ctx.beginPath()
    ctx.moveTo(side * 0.45, 0.12)
    ctx.quadraticCurveTo(side * 0.56, 0.4, side * 0.5, 0.64)
    ctx.stroke()
  }
  oval(ctx, 0, 0.43, 0.4, 0.33, CREAM)
  const blink = t % 4.3 < 0.13
  eye(ctx, -0.42, face.eyes, blink)
  eye(ctx, 0.42, face.eyes, blink)
  oval(ctx, 0, 0.27, 0.14, 0.095, SOOT)
  oval(ctx, -0.04, 0.24, 0.045, 0.025, 'rgb(255 255 255 / 0.6)')
  mouth(ctx, face.mouth, t)

  // Flying goggles, pushed up on the forehead.
  ctx.strokeStyle = '#4d3328'
  ctx.lineWidth = 0.13
  ctx.beginPath()
  ctx.moveTo(-0.98, -0.42)
  ctx.quadraticCurveTo(0, -0.96, 0.98, -0.42)
  ctx.stroke()
  for (const x of [-0.27, 0.27]) {
    oval(ctx, x, -0.72, 0.25, 0.2, '#b98a3e', x * 0.6)
    oval(ctx, x, -0.72, 0.18, 0.135, '#9fd6dd', x * 0.6)
    oval(ctx, x - 0.05, -0.76, 0.07, 0.04, 'rgb(255 255 255 / 0.85)')
  }

  // Scarf, wound twice.
  ctx.strokeStyle = '#2f8689'
  ctx.lineWidth = 0.28
  ctx.beginPath()
  ctx.moveTo(-0.58, 0.9)
  ctx.quadraticCurveTo(0, 1.16, 0.58, 0.9)
  ctx.stroke()
  ctx.strokeStyle = '#f0b64e'
  ctx.lineWidth = 0.06
  ctx.beginPath()
  ctx.moveTo(-0.5, 0.97)
  ctx.quadraticCurveTo(0, 1.21, 0.5, 0.97)
  ctx.stroke()

  if (helmet > 0.01) {
    ctx.globalAlpha = Math.min(1, helmet * 1.5)
    const r = 1.42 * (0.75 + 0.25 * helmet)
    const y = -0.12 - (1 - helmet) * 0.9
    const glass = ctx.createRadialGradient(-0.4, y - 0.5, 0.1, 0, y, r)
    glass.addColorStop(0, 'rgb(220 245 255 / 0.1)')
    glass.addColorStop(0.78, 'rgb(170 215 245 / 0.14)')
    glass.addColorStop(1, 'rgb(215 240 255 / 0.62)')
    oval(ctx, 0, y, r, r, glass)
    ctx.strokeStyle = 'rgb(255 255 255 / 0.85)'
    ctx.lineWidth = 0.1
    ctx.beginPath()
    ctx.arc(0, y, r * 0.83, Math.PI * 1.1, Math.PI * 1.36)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, y, r * 0.83, Math.PI * 1.42, Math.PI * 1.46)
    ctx.stroke()
    ctx.fillStyle = '#eceff5'
    ctx.beginPath()
    ctx.roundRect(-0.92, y + r * 0.8, 1.84, 0.27, 0.13)
    ctx.fill()
    ctx.fillStyle = '#d98a3a'
    ctx.fillRect(-0.92 + 0.13, y + r * 0.8 + 0.17, 1.58, 0.06)
  }
  ctx.restore()
}
