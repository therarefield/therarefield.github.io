import type { Rng } from '../game/rng.ts'
import { css, type Rgb } from './colour.ts'

export type Ctx = CanvasRenderingContext2D
/** Art drawn once and stamped every frame. Sizes are in CSS pixels. */
export interface Sprite { image: HTMLCanvasElement; w: number; h: number }

export function makeSprite(w: number, h: number, scale: number, draw: (ctx: Ctx) => void): Sprite {
  const image = document.createElement('canvas')
  image.width = Math.max(1, Math.ceil(w * scale))
  image.height = Math.max(1, Math.ceil(h * scale))
  const ctx = image.getContext('2d')!
  ctx.scale(scale, scale)
  draw(ctx)
  return { image, w, h }
}

/** A soft ball of light, for bloom. Draw with the "lighter" blend. */
export const glowSprite = (colour: Rgb): Sprite =>
  makeSprite(128, 128, 1, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, css(colour, 1))
    g.addColorStop(0.18, css(colour, 0.5))
    g.addColorStop(0.5, css(colour, 0.12))
    g.addColorStop(1, css(colour, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })

export function stampGlow(ctx: Ctx, glow: Sprite, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0.003) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.drawImage(glow.image, x - r, y - r, r * 2, r * 2)
  ctx.restore()
}

function puff(ctx: Ctx, x: number, y: number, r: number, colour: Rgb, alpha: number, edge = 0.72): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, css(colour, alpha))
  g.addColorStop(edge, css(colour, alpha))
  g.addColorStop(1, css(colour, 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 7)
  ctx.fill()
}

export interface CloudTint { light: Rgb; base: Rgb; shade: Rgb }

/** A gouache-style cumulus: shaded belly, warm body, lit crown. */
export function cloudSprite(rng: Rng, w: number, tint: CloudTint, scale: number): Sprite {
  const h = w * 0.56
  return makeSprite(w, h, scale, (ctx) => {
    const floor = h * 0.74
    const puffs: [number, number, number][] = []
    const peak = 0.35 + rng() * 0.3
    for (let i = 0; i < 13; i++) {
      const u = 0.13 + (i / 12) * 0.74
      const hump = Math.exp(-(((u - peak) / 0.24) ** 2))
      const r = w * (0.055 + hump * 0.085 + rng() * 0.03)
      puffs.push([u * w, floor - r * 0.55 - hump * h * 0.2 * rng(), r])
    }
    for (const [x, y, r] of puffs) puff(ctx, x, y + r * 0.22, r * 1.06, tint.shade, 0.85)
    for (const [x, y, r] of puffs) puff(ctx, x - r * 0.05, y - r * 0.02, r * 0.98, tint.base, 0.95)
    for (const [x, y, r] of puffs) puff(ctx, x - r * 0.2, y - r * 0.26, r * 0.68, tint.light, 0.8, 0.45)
    for (let i = 0; i < 7; i++) {
      const [x, y, r] = puffs[2 + Math.floor(rng() * 9)]!
      puff(ctx, x + (rng() - 0.5) * r, y - r * 0.4 * rng(), r * 0.32, tint.light, 0.5, 0.3)
    }
    // Let the belly melt into the air.
    ctx.globalCompositeOperation = 'destination-out'
    const g = ctx.createLinearGradient(0, floor - h * 0.1, 0, h * 0.97)
    g.addColorStop(0, 'rgb(0 0 0 / 0)')
    g.addColorStop(1, 'rgb(0 0 0 / 1)')
    ctx.fillStyle = g
    ctx.fillRect(0, floor - h * 0.1, w, h)
  })
}

/** Long combed strands: cirrus by day, glowing noctilucent clouds by night. */
export function wispSprite(rng: Rng, w: number, colour: Rgb, scale: number): Sprite {
  const h = w * 0.26
  return makeSprite(w, h, scale, (ctx) => {
    for (let i = 0; i < 26; i++) {
      const len = w * (0.2 + rng() * 0.4)
      const x = rng() * (w - len)
      const y = h * (0.2 + rng() * 0.6)
      ctx.save()
      ctx.translate(x + len / 2, y)
      ctx.rotate((rng() - 0.6) * 0.12)
      ctx.scale(len / 2, h * (0.02 + rng() * 0.07))
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, css(colour, 0.32))
      g.addColorStop(1, css(colour, 0))
      ctx.fillStyle = g
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
  })
}
