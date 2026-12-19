import { countOutcomes, outcomeOf, type Outcome } from './stats.ts'
import { getTier } from './tiers.ts'
import type { RoundResult } from './types.ts'

/** One bar per prompt, taller for rarer. Reads as a flight even without colour. */
const BARS: Record<Outcome, string> = {
  pigeon: '▁', kite: '▂', cloudbreaker: '▄', jetstream: '▅', aurora: '▇', outOfThisWorld: '█', turbulence: '×',
}
/** Longer Endless flights would wrap into noise. */
const MAX_BARS = 20

export interface ShareDetails {
  /** Such as "Saturday 19 December" or "Endless Sky, Survival". */
  title: string
  height: string
  where: string
  rounds: readonly RoundResult[]
  streak?: number
  link?: string | null
}

/** A result to paste anywhere. Never mentions a prompt, guess or answer. */
export function shareText({ title, height, where, rounds, streak = 0, link }: ShareDetails): string {
  const counts = countOutcomes(rounds)
  const rare = (['outOfThisWorld', 'aurora'] as const)
    .filter((t) => counts[t])
    .map((t) => `${counts[t]} ${getTier(t).name}`)
  return [
    `Rarefied: ${title}`,
    `${height}. ${where}.`,
    rounds.length <= MAX_BARS && rounds.map((r) => BARS[outcomeOf(r)]).join(' '),
    rare.length > 0 && `Rare finds: ${rare.join(', ')}`,
    streak > 1 && `Streak: ${streak} days`,
    link,
  ].filter(Boolean).join('\n')
}
