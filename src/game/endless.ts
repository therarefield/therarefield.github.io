import { seededRng, shuffle } from './rng.ts'
import { openRound, type ActiveRound, type Step } from './round.ts'
import { altitude } from './scoring.ts'
import type { Prompt, RoundResult, TierId } from './types.ts'

export type EndlessMode = 'survival' | 'free'
export const MAX_BALLOONS = 3
export const FREE_ROUND_MS = 25_000
const FINDS_KEPT = 60

export interface Best { altitude: number; answers: number }
export interface EndlessRun {
  /** Unique to this run; also seeds its shuffles. */
  id: string
  mode: EndlessMode
  /** Free Flight only: whether prompts burn fuel. Survival always does. */
  timed: boolean
  /** Prompts still to come before the next reshuffle. */
  deck: string[]
  pass: number
  rounds: RoundResult[]
  current: ActiveRound | null
  over: boolean
  /** The records this run set out to beat. */
  before: Best
}

export const newEndlessRun = (id: string, mode: EndlessMode, timed: boolean, before: Best): EndlessRun => ({
  id, mode, timed: timed || mode === 'survival', deck: [], pass: 0, rounds: [], current: null, over: false, before,
})

const restores = (tier: TierId) => tier === 'aurora' || tier === 'outOfThisWorld'

/** Turbulence costs a balloon; Aurora or better mends one. */
export const balloonsLeft = (rounds: readonly RoundResult[]): number =>
  rounds.reduce(
    (n, r) => (r.kind === 'turbulence' ? n - 1 : restores(r.tier) ? Math.min(MAX_BALLOONS, n + 1) : n),
    MAX_BALLOONS,
  )

/** Survival's fuel: one second less every 5 prompts, down to 12. */
export const survivalRoundMs = (flown: number): number => Math.max(12, 25 - Math.floor(flown / 5)) * 1000

export const usedAnswers = (rounds: readonly RoundResult[], promptId: string): ReadonlySet<string> =>
  new Set(rounds.flatMap((r) => (r.kind === 'answered' && r.promptId === promptId ? [r.answer] : [])))

/** Every prompt once, in a new order, leaving out any with nothing left to say. */
function deal(run: EndlessRun, pool: readonly Prompt[]): string[] {
  const open = pool.filter((p) => usedAnswers(run.rounds, p.id).size < p.answers.length).map((p) => p.id)
  const deck = shuffle(open, seededRng(`${run.id}:${run.pass}`))
  // A reshuffle must not serve the same prompt twice in a row.
  if (deck.length > 1 && deck[0] === run.rounds.at(-1)?.promptId) deck.push(deck.shift()!)
  return deck
}

/** Opens the next prompt. Does nothing if one is open or the run is over. */
export function nextEndless(run: EndlessRun, pool: readonly Prompt[], now: number): EndlessRun {
  if (run.over || run.current) return run
  const known = new Set(pool.map((p) => p.id))
  let { pass } = run
  let deck = run.deck.filter((id) => known.has(id))
  if (!deck.length) {
    deck = deal(run, pool)
    pass++
  }
  const [id, ...rest] = deck
  // Every answer to every prompt has been said. Quite a flight.
  if (id === undefined) return { ...run, over: true }
  const ms = run.mode === 'survival' ? survivalRoundMs(run.rounds.length) : run.timed ? FREE_ROUND_MS : null
  return { ...run, deck: rest, pass, current: openRound(id, now, ms) }
}

export function applyEndless(run: EndlessRun, step: Step): EndlessRun {
  if (!step.done) return { ...run, current: step.round }
  const rounds = [...run.rounds, step.result]
  return { ...run, rounds, current: null, over: run.mode === 'survival' && balloonsLeft(rounds) <= 0 }
}

/** Ends the run where it is. A prompt still open simply goes unanswered. */
export const landRun = (run: EndlessRun): EndlessRun => ({ ...run, current: null, over: true })

export interface Find { promptId: string; answer: string; tier: TierId }
export interface Logbook {
  best: Record<EndlessMode, Best>
  /** Different Aurora and Out of This World answers, rarest first, then newest. */
  finds: Find[]
}

export const emptyLogbook = (): Logbook => ({
  best: { survival: { altitude: 0, answers: 0 }, free: { altitude: 0, answers: 0 } }, finds: [],
})

export const answersGiven = (rounds: readonly RoundResult[]): number =>
  rounds.filter((r) => r.kind === 'answered').length

/** Rarest first, and the newest first among equals. */
export function rarest(rounds: readonly RoundResult[]): Find[] {
  const finds = rounds.flatMap((r) =>
    r.kind === 'answered' && restores(r.tier) ? [{ promptId: r.promptId, answer: r.answer, tier: r.tier }] : [])
  return sortFinds(finds.reverse())
}
const sortFinds = (finds: Find[]): Find[] =>
  finds.sort((a, b) => +(b.tier === 'outOfThisWorld') - +(a.tier === 'outOfThisWorld'))

/** Called after every prompt, so closing the page never loses a record. */
export function logRound(log: Logbook, run: EndlessRun): Logbook {
  const best = log.best[run.mode]
  const latest = rarest(run.rounds.slice(-1))
  const old = log.finds.filter((f) => !latest.some((l) => l.promptId === f.promptId && l.answer === f.answer))
  return {
    best: {
      ...log.best,
      [run.mode]: {
        altitude: Math.max(best.altitude, altitude(run.rounds)),
        answers: Math.max(best.answers, answersGiven(run.rounds)),
      },
    },
    finds: sortFinds([...latest, ...old]).slice(0, FINDS_KEPT),
  }
}
