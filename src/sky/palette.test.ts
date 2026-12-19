import { expect, it } from 'vitest'
import { contrast, fromLab, hex, toLab } from './colour.ts'
import { CREAM, fade, INK, skyAt, skyInk } from './palette.ts'

it('round-trips colours through OKLab', () => {
  fromLab(toLab(hex('#3b78bb'))).forEach((c, i) => expect(c).toBeCloseTo(hex('#3b78bb')[i]!, 1))
})

it('blends without visible jumps at any altitude', () => {
  for (let m = 0; m < 150_000; m += 250) {
    const [a, b] = [skyAt(m), skyAt(m + 250)]
    for (const k of ['top', 'mid', 'low'] as const) {
      a[k].forEach((c, i) => expect(Math.abs(c - b[k][i]!)).toBeLessThan(6))
    }
  }
})

it('keeps the large title readable on the sky at every altitude', () => {
  for (let m = 0; m <= 300_000; m += 500) {
    const ink = skyInk(m) === 'ink' ? INK : CREAM
    expect(contrast(ink, skyAt(m).top), `${m} m`).toBeGreaterThanOrEqual(3)
  }
})

it('fades in and out', () => {
  expect([0, 10, 15, 20, 25, 30].map((x) => fade(x, 10, 20, 20, 30))).toEqual([0, 0, 0.5, 1, 0.5, 0])
})
