import { isComplete, type DailyRun } from './dailyRun.ts'
import { altitude, reachedSpace } from './scoring.ts'
import { TIER_IDS, type RoundResult, type TierId } from './types.ts'

const DAY_MS = 86_400_000
export type Outcome = TierId | 'turbulence'
export const outcomeOf = (r: RoundResult): Outcome => (r.kind === 'answered' ? r.tier : 'turbulence')

/** Commonest to rarest, then Turbulence. */
export const OUTCOMES: readonly Outcome[] = [...TIER_IDS, 'turbulence']

export function countOutcomes(rounds: readonly RoundResult[]): Record<Outcome, number> {
  const counts = Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Record<Outcome, number>
  for (const r of rounds) counts[outcomeOf(r)]++
  return counts
}

export interface DailyStats {
  flights: number
  bestAltitude: number
  averageAltitude: number
  spaceFlights: number
  longestStreak: number
  outcomes: Record<Outcome, number>
}

/** Figures from every finished Daily Ascent. Unfinished flights don't count. */
export function dailyStats(runs: Readonly<Record<string, DailyRun>>): DailyStats {
  const done = Object.values(runs).filter(isComplete).sort((a, b) => a.date.localeCompare(b.date))
  const heights = done.map((r) => altitude(r.rounds))
  let longestStreak = 0
  let row = 0
  let last = NaN
  for (const { date } of done) {
    const day = Date.parse(date)
    row = day - last === DAY_MS ? row + 1 : 1
    last = day
    longestStreak = Math.max(longestStreak, row)
  }
  return {
    flights: done.length,
    bestAltitude: Math.max(0, ...heights),
    averageAltitude: done.length ? Math.round(heights.reduce((a, b) => a + b, 0) / done.length) : 0,
    spaceFlights: done.filter((r) => reachedSpace(r.rounds)).length,
    longestStreak,
    outcomes: countOutcomes(done.flatMap((r) => r.rounds)),
  }
}
