import { expect, it } from 'vitest'
import { altitude, reachedSpace, totalPoints } from './scoring.ts'
import { TIERS, tierClimb } from './tiers.ts'
import { TIER_IDS, type RoundResult, type TierId } from './types.ts'

const hit = (tier: TierId): RoundResult => ({ kind: 'answered', promptId: 'p', guess: 'g', answer: 'a', tier })
const miss: RoundResult = { kind: 'turbulence', promptId: 'p', guess: null, reason: 'timeout' }
const times = (n: number, tier: TierId) => Array.from({ length: n }, () => hit(tier))

it('matches the published tier table', () => {
  expect(TIERS.map((t) => t.id)).toEqual(TIER_IDS)
  expect(TIERS.map((t) => t.points)).toEqual([10, 25, 45, 65, 85, 100])
  expect(TIERS.map((t) => tierClimb(t.id))).toEqual([1500, 3750, 6750, 9750, 12750, 15000])
})

it('scores Turbulence as nothing', () => {
  expect(totalPoints([])).toBe(0)
  expect(totalPoints([miss, hit('kite'), miss])).toBe(25)
})

it('puts space within reach of only near-perfect dailies', () => {
  expect(altitude(times(7, 'outOfThisWorld'))).toBe(105_000)
  expect(reachedSpace([...times(5, 'outOfThisWorld'), ...times(2, 'aurora')])).toBe(true)
  expect(reachedSpace([...times(6, 'outOfThisWorld'), hit('jetstream')])).toBe(false)
})
