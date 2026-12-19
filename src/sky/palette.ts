import { contrast, fromLab, hex, mix, toLab, type Rgb } from './colour.ts'

/** Sky colours by altitude in metres: top of the screen, middle, and horizon. */
const STOPS = ([
  [0, '#86bfe0', '#f7dcb8', '#ffc08e'],
  [5_000, '#6db2e0', '#c2dfe6', '#ffe0b4'],
  [12_000, '#5ba3dc', '#a9d4ea', '#fff0cf'],
  [20_000, '#3b78bb', '#e6cfa4', '#ffdb92'],
  [36_000, '#2f5a9f', '#cf9f92', '#ffc47c'],
  [50_000, '#242f76', '#624f97', '#dd8f88'],
  [66_000, '#151a4d', '#2d2b74', '#66509a'],
  [85_000, '#0a0f30', '#122150', '#1f4d70'],
  [100_000, '#04060f', '#070c20', '#10294f'],
  [140_000, '#020308', '#04060f', '#0a1833'],
] as const).map(([at, ...colours]) => ({ at, lab: colours.map((c) => toLab(hex(c))) }))

export interface SkyColours { top: Rgb; mid: Rgb; low: Rgb }

/** Faint colours that deep space drifts between: middle of the screen, then horizon. */
const TINTS = ([
  ['#04060f', '#0a1833'], ['#0b0718', '#24123c'], ['#04101a', '#0a2e38'], ['#12081a', '#3a1830'],
  ['#060a20', '#142250'], ['#140a10', '#3a2018'], ['#05100f', '#10332c'],
] as const).map((pair) => pair.map((c) => toLab(hex(c))) as [Rgb, Rgb])
const TINT_M = 45_000

function deepSkyAt(altitude: number): SkyColours {
  const u = (altitude - 140_000) / TINT_M
  const i = Math.floor(u)
  const [a, b] = [TINTS[i % TINTS.length]!, TINTS[(i + 1) % TINTS.length]!]
  return {
    top: hex('#020308'),
    mid: fromLab(mix(a[0], b[0], u - i)),
    low: fromLab(mix(a[1], b[1], u - i)),
  }
}

export function skyAt(altitude: number): SkyColours {
  if (altitude >= 140_000) return deepSkyAt(altitude)
  let i = STOPS.findIndex((s) => s.at > altitude)
  if (i < 0) i = STOPS.length
  const a = STOPS[Math.max(0, i - 1)]!
  const b = STOPS[Math.min(STOPS.length - 1, i)]!
  const t = a === b ? 0 : Math.max(0, (altitude - a.at) / (b.at - a.at))
  const [top, mid, low] = a.lab.map((c, j) => fromLab(mix(c, b.lab[j]!, t))) as [Rgb, Rgb, Rgb]
  return { top, mid, low }
}

export const INK: Rgb = hex('#2c2a35')
export const CREAM: Rgb = hex('#fff8ea')

/** Which text colour reads best straight on the upper sky. */
export const skyInk = (altitude: number): 'ink' | 'cream' => {
  const { top } = skyAt(altitude)
  return contrast(INK, top) >= contrast(CREAM, top) ? 'ink' : 'cream'
}

/** 0 outside a..d, 1 between b and c, smooth in between. */
export function fade(x: number, a: number, b: number, c = Infinity, d = Infinity): number {
  const ramp = (t: number) => ((t = Math.min(1, Math.max(0, t))), t * t * (3 - 2 * t))
  const up = a === b ? +(x >= a) : ramp((x - a) / (b - a))
  return c === Infinity ? up : Math.min(up, 1 - ramp((x - c) / (d - c)))
}
