import { expect, it } from 'vitest'
import { CHIMES } from '../audio/chimes.ts'
import { LAND_MS, timelineFor } from './reveal.ts'
import { TIER_IDS, type RoundResult, type TierId } from './types.ts'

const hit = (tier: TierId): RoundResult => ({ kind: 'answered', promptId: 'p', guess: 'g', answer: 'a', tier })
const length = (r: RoundResult, calm = false) => {
  const t = timelineFor(r, calm)
  return t.suspense + t.climb + LAND_MS
}
const rising = (n: number[]) => n.every((x, i) => i === 0 || x > n[i - 1]!)

it('keeps every reveal under 2.5 seconds, longer for rarer tiers', () => {
  const lengths = TIER_IDS.map((t) => length(hit(t)))
  expect(Math.max(...lengths)).toBeLessThan(2500)
  expect(rising(lengths)).toBe(true)
})

it('drops the climb for reduced motion and Turbulence', () => {
  expect(timelineFor(hit('aurora'), true).climb).toBe(0)
  expect(timelineFor({ kind: 'turbulence', promptId: 'p', guess: null, reason: 'timeout' }, false).climb).toBe(0)
})

it('rings higher for rarer tiers', () => {
  expect(rising(TIER_IDS.map((t) => Math.max(...CHIMES[t].map(([f]) => f))))).toBe(true)
})
