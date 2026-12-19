import { EDGE_OF_SPACE_M, roundPoints } from '../game/scoring.ts'
import { placeNumber } from '../game/places.ts'
import { placeLabel, type Messages } from '../i18n/index.ts'
import { seededRng } from '../game/rng.ts'
import { outcomeOf } from '../game/stats.ts'
import { getTier, METRES_PER_POINT, tierFill } from '../game/tiers.ts'
import type { RoundResult } from '../game/types.ts'
import { drawBalloon, makeBalloon } from './balloon.ts'
import { css, hex } from './colour.ts'
import { fade, skyAt } from './palette.ts'
import { cloudSprite, makeSprite, type Ctx, type Sprite } from './sprites.ts'
import { TIER_PATHS } from './tierPaths.ts'

export interface MapLayout {
  w: number
  h: number
  /** Height of the meadow from the bottom edge. */
  ground: number
  /** Total height of the balloon. */
  balloon: number
  /** Clear space above the balloon at its highest. */
  head: number
  badge: number
  text: number
  words: Messages
  /** Places are left unmarked above this line, to leave room for a heading. */
  heading?: number
  scale: number
}

const FONT = "'Atkinson Hyperlegible', sans-serif"
/** A short flight still shows some sky. */
const MIN_TOP_M = 15_000

interface Stop { x: number; y: number; round: RoundResult }

export interface FlightMap {
  /** Pass 0 to 1 to show part of the journey. */
  draw: (ctx: Ctx, progress?: number) => void
  altitudeAt: (y: number) => number
}

/** The whole climb as an illustrated map. */
export function makeFlightMap(rounds: readonly RoundResult[], o: MapLayout): FlightMap {
  const { w, h } = o
  let total = 0
  const heights = rounds.map((r) => (total += roundPoints(r) * METRES_PER_POINT))
  const floor = h - o.ground
  const metresPerPx = Math.max(total, MIN_TOP_M) / (floor - o.head - o.balloon - o.badge)
  const yOf = (m: number) => floor - m / metresPerPx
  const left = o.badge * 1.6
  const right = w - Math.max(o.balloon * 0.34, o.badge * 1.6)
  const step = (right - left) / Math.max(1, rounds.length)
  const stops: Stop[] = rounds.map((round, i) => ({ x: left + step * (i + 1), y: yOf(heights[i]!), round }))
  const badge = Math.min(o.badge, step * 0.42)

  const points: [number, number][] = [[left, floor]]
  const ends: number[] = []
  let from = { x: left, y: floor }
  for (const { x, y, round } of stops) {
    for (let i = 1; i <= 24; i++) {
      const p = i / 24
      const bumpy = round.kind === 'turbulence' ? Math.sin(p * Math.PI * 4) * Math.sin(p * Math.PI) * badge * 0.7 : 0
      points.push([from.x + (x - from.x) * p, from.y + (y - from.y) * p * p * (3 - 2 * p) - bumpy])
    }
    ends.push(points.length - 1)
    from = { x, y }
  }

  const art = makeBalloon(o.balloon, o.scale)
  const backdrop = makeSprite(w, h, o.scale, (ctx) => drawBackdrop(ctx, o, floor, metresPerPx, yOf))

  const draw: FlightMap['draw'] = (ctx, progress = 1) => {
    ctx.drawImage(backdrop.image, 0, 0, w, h)
    const at = progress * (points.length - 1)
    const i = Math.floor(at)
    const [a, b] = [points[i]!, points[Math.min(i + 1, points.length - 1)]!]
    const tip = [a[0] + (b[0] - a[0]) * (at - i), a[1] + (b[1] - a[1]) * (at - i)] as const

    // Stitched like the balloon: cream thread on a dark seam.
    ctx.lineCap = ctx.lineJoin = 'round'
    const trace = () => {
      ctx.beginPath()
      for (const p of points.slice(0, i + 1)) ctx.lineTo(...p)
      ctx.lineTo(...tip)
      ctx.stroke()
    }
    const thread = Math.max(2, o.badge * 0.2)
    ctx.strokeStyle = 'rgb(40 28 58 / 0.5)'
    ctx.lineWidth = thread * 2.1
    trace()
    ctx.strokeStyle = '#fff4dc'
    ctx.lineWidth = thread
    ctx.setLineDash([thread * 2.4, thread * 2])
    trace()
    ctx.setLineDash([])

    stops.forEach((s, n) => {
      if (at >= ends[n]!) drawBadge(ctx, s, badge)
    })
    const altitude = (floor - tip[1]) * metresPerPx
    drawBalloon(ctx, art, tip[0], progress < 1 || !stops.length ? tip[1] : tip[1] - badge - 1, {
      size: o.balloon, tilt: progress < 1 ? 0.06 : 0, burn: progress < 1 ? 0.8 : 0, night: fade(altitude, 40_000, 80_000),
      helmet: +(altitude >= 85_000), reaction: null, t: progress * 3 + 1,
    })
  }
  return { draw, altitudeAt: (y) => (floor - y) * metresPerPx }
}

function drawBadge(ctx: Ctx, { x, y, round }: Stop, r: number): void {
  const tier = round.kind === 'answered' ? getTier(round.tier) : null
  const colours = tier ? tierFill(tier).match(/#\w{6}/g)! : ['#cfc9d6']
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
  colours.forEach((c, i) => g.addColorStop(i / Math.max(1, colours.length - 1), c))
  ctx.fillStyle = g
  ctx.strokeStyle = '#fffaf1'
  ctx.lineWidth = Math.max(1, r * 0.14)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 7)
  ctx.fill()
  ctx.stroke()
  if (r < 7) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r / 18, r / 18)
  ctx.translate(-12, -12)
  ctx.strokeStyle = '#2c2a35'
  ctx.lineWidth = 1.8
  ctx.stroke(new Path2D(TIER_PATHS[outcomeOf(round)]))
  ctx.restore()
}

function drawBackdrop(ctx: Ctx, { w, h, text, words, heading = 0 }: MapLayout, floor: number, metresPerPx: number, yOf: (m: number) => number): void {
  const sky = ctx.createLinearGradient(0, floor, 0, 0)
  const top = floor * metresPerPx
  sky.addColorStop(0, css(skyAt(0).low))
  for (let i = 1; i <= 16; i++) {
    // Past the edge of space the sky is black enough; keep some blue at its foot.
    sky.addColorStop(0.05 + (i / 16) * 0.95, css(skyAt(Math.min((top * i) / 16, 139_000)).top))
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  const rng = seededRng('flight map')
  for (let i = 0; i < w * 0.5; i++) {
    const [x, y, size] = [rng() * w, rng() * floor, (0.4 + rng() ** 3 * 1.3) * (text / 13)]
    const alpha = fade((floor - y) * metresPerPx, 45_000, 85_000) * (0.4 + rng() * 0.6)
    if (alpha <= 0) continue
    ctx.fillStyle = `rgb(255 248 228 / ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, size, 0, 7)
    ctx.fill()
  }

  const tint = { light: hex('#fffdf6'), base: hex('#fbe9dc'), shade: hex('#cdbcd2') }
  const clouds: Sprite[] = [0, 1, 2].map(() => cloudSprite(rng, w * 0.3, tint, 2))
  ctx.globalAlpha = 0.8
  for (let i = 0; i < 9; i++) {
    const c = clouds[i % 3]!
    const size = 0.45 + rng() * 0.5
    ctx.drawImage(c.image, ((i * 0.37 + rng() * 0.1) % 1.1) * w - c.w * size * 0.6, yOf(5_000 + rng() * 9_000) - c.h * size * 0.5, c.w * size, c.h * size)
  }
  ctx.globalAlpha = 1

  // Places the flight passed, or would have reached next.
  ctx.font = `700 ${text}px ${FONT}`
  ctx.textBaseline = 'middle'
  let last = floor - text
  for (let i = 1; ; i++) {
    const place = placeNumber(i)
    const y = yOf(place.at)
    if (y < heading + text * 1.6) break
    if (last - y < text * 2.4 && place.at !== EDGE_OF_SPACE_M) continue
    last = y
    ctx.strokeStyle = place.at === EDGE_OF_SPACE_M ? '#f2c14e' : 'rgb(255 250 241 / 0.6)'
    ctx.lineWidth = text / 10
    ctx.setLineDash([text * 0.2, text * 0.45])
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
    ctx.setLineDash([])
    const [name] = placeLabel(words, place)
    const label = ctx.measureText(name).width
    ctx.fillStyle = place.at === EDGE_OF_SPACE_M ? '#f2c14e' : 'rgb(255 250 241 / 0.92)'
    ctx.beginPath()
    ctx.roundRect(text * 0.6, y - text * 0.8, label + text, text * 1.6, text * 0.5)
    ctx.fill()
    ctx.fillStyle = '#2c2a35'
    ctx.fillText(name, text * 1.1, y + text * 0.05)
  }

  const hill = (colour: string, rise: number, shift: number) => {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w; x += w / 40) ctx.lineTo(x, floor - rise * (h - floor) * (0.5 + 0.5 * Math.sin((x / w) * 6 + shift)))
    ctx.lineTo(w, h)
    ctx.fill()
  }
  hill('#b99ac0', 0.9, 1)
  hill('#86ad78', 0.4, 3.4)
  hill('#7cab5c', 0, 0)
}
