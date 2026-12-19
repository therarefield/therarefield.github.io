import { openRound, type ActiveRound, type Step } from './round.ts'
import type { RoundResult } from './types.ts'

export const DAILY_ROUND_MS = 25_000
const DAY_MS = 86_400_000

export interface DailyRun {
  date: string
  /** Fixed at take-off, so a content update cannot change a flight in progress. */
  promptIds: string[]
  rounds: RoundResult[]
  /** The prompt on screen, or null between prompts. */
  current: ActiveRound | null
}

export const newDailyRun = (date: string, promptIds: string[]): DailyRun => ({
  date, promptIds, rounds: [], current: null,
})

export const isComplete = (run: DailyRun): boolean => run.rounds.length >= run.promptIds.length

/** Opens the next prompt. Does nothing if one is open or the flight is over. */
export function nextRound(run: DailyRun, now: number): DailyRun {
  const id = run.promptIds[run.rounds.length]
  if (run.current || id === undefined) return run
  return { ...run, current: openRound(id, now, DAILY_ROUND_MS) }
}

export function applyStep(run: DailyRun, step: Step): DailyRun {
  return step.done
    ? { ...run, rounds: [...run.rounds, step.result], current: null }
    : { ...run, current: step.round }
}

/** Finished dailies in a row, ending today or yesterday. */
export function streak(runs: Readonly<Record<string, DailyRun>>, today: string): number {
  const flown = (day: number) => {
    const run = runs[new Date(day).toISOString().slice(0, 10)]
    return run !== undefined && isComplete(run)
  }
  let day = Date.parse(today)
  // Today's flight may still be ahead; that does not break the streak.
  if (!flown(day)) day -= DAY_MS
  let count = 0
  for (; flown(day); day -= DAY_MS) count++
  return count
}
