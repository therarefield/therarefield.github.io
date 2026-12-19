import type { RoundResult, TierId } from './types.ts'

/** After an answer: hold your breath, climb, then the tier name lands. */
export type Stage = 'suspense' | 'climb' | 'landed'
export interface Timeline { suspense: number; climb: number }

/** The landing animation itself, as timed in app.css. */
export const LAND_MS = 350
const SUSPENSE_MS = 450
/** Rarer answers earn a longer ride. */
const CLIMB_MS: Record<TierId, number> = {
  pigeon: 750, kite: 950, cloudbreaker: 1150, jetstream: 1300, aurora: 1500, outOfThisWorld: 1650,
}
/** Enough to finish a skipped climb without a jolt. */
export const HURRY_MS = 220

export function timelineFor(result: RoundResult, calm: boolean): Timeline {
  if (result.kind === 'turbulence') return { suspense: result.reason === 'timeout' ? 150 : SUSPENSE_MS, climb: 0 }
  return { suspense: SUSPENSE_MS, climb: calm ? 0 : CLIMB_MS[result.tier] }
}
