import { describe, expect, it } from 'vitest'
import { promptById } from '../data/index.ts'
import { applyStep, DAILY_ROUND_MS, isComplete, newDailyRun, nextRound, streak, type DailyRun } from './dailyRun.ts'
import { confirmRound, CONFIRM_GRACE_MS, expireRound, guessRound, openRound, timeLeft, type ActiveRound, type Step } from './round.ts'

const africa = promptById.get('african-countries')!
const start = () => openRound(africa.id, 0, 25_000)
const still = (step: Step): ActiveRound => {
  if (step.done) throw new Error('round ended early')
  return step.round
}

describe('a round', () => {
  it('ends on a valid answer', () => {
    expect(guessRound(start(), africa, ' togo ', 1000)).toEqual({
      done: true,
      result: { kind: 'answered', promptId: africa.id, guess: 'togo', answer: 'Togo', tier: 'jetstream' },
    })
  })

  it('gives one retry, then Turbulence', () => {
    const round = still(guessRound(start(), africa, 'France', 1000))
    expect(round.rejected).toBe('France')
    expect(guessRound(round, africa, 'Chad', 2000)).toMatchObject({ result: { answer: 'Chad' } })
    expect(guessRound(round, africa, 'Spain', 2000)).toMatchObject({
      result: { kind: 'turbulence', reason: 'invalid', guess: 'Spain' },
    })
  })

  it('does not burn the retry on a repeat or an empty guess', () => {
    const round = still(guessRound(start(), africa, 'France', 1000))
    expect(still(guessRound(round, africa, 'france!', 1100))).toEqual(round)
    expect(still(guessRound(round, africa, '  ', 1200))).toEqual(round)
  })

  it('asks which answer was meant and accepts the choice', () => {
    const round = still(guessRound(start(), africa, 'Congo', 1000))
    expect(round.confirming?.options).toHaveLength(2)
    expect(confirmRound(round, africa, 'DR Congo', 2000)).toMatchObject({ result: { answer: 'DR Congo', tier: 'kite' } })
    // Only offered answers count.
    expect(still(confirmRound(round, africa, 'Comoros', 2000))).toEqual(round)
    expect(still(confirmRound(round, africa, null, 2000))).toMatchObject({ rejected: 'Congo', confirming: null })
  })

  it('leaves time to confirm a last-second answer', () => {
    const round = still(guessRound(start(), africa, 'Congo', 24_900))
    expect(round.deadline).toBe(24_900 + CONFIRM_GRACE_MS)
    expect(confirmRound(round, africa, 'DR Congo', 26_000).done).toBe(true)
  })

  it('times out on the wall clock', () => {
    expect(expireRound(start(), 24_999).done).toBe(false)
    expect(guessRound(start(), africa, 'Togo', 25_000)).toMatchObject({ result: { reason: 'timeout' } })
    expect(timeLeft(start(), 99_999)).toBe(0)
    expect(timeLeft(start(), -5000)).toBe(25_000)
  })
})

const timeout = (run: DailyRun) => applyStep(run, expireRound(run.current!, run.current!.deadline))
const flown = (date: string) => timeout(nextRound(newDailyRun(date, ['a']), 0))

describe('a daily run', () => {
  it('moves through its prompts once', () => {
    let run = nextRound(newDailyRun('2026-12-19', ['a', 'b']), 0)
    expect(run.current).toMatchObject({ promptId: 'a', deadline: DAILY_ROUND_MS })
    expect(nextRound(run, 9000)).toBe(run)
    run = nextRound(timeout(run), 30_000)
    expect(run.current?.promptId).toBe('b')
    run = timeout(run)
    expect(isComplete(run)).toBe(true)
    expect(nextRound(run, 0)).toBe(run)
  })

  it('counts streaks over finished days only', () => {
    const runs = Object.fromEntries(['2026-12-30', '2026-12-31', '2027-01-01'].map((d) => [d, flown(d)]))
    expect(streak(runs, '2027-01-01')).toBe(3)
    expect(streak(runs, '2027-01-02')).toBe(3)
    expect(streak(runs, '2027-01-03')).toBe(0)
    expect(streak({ ...runs, '2027-01-02': newDailyRun('2027-01-02', ['a']) }, '2027-01-02')).toBe(3)
    expect(streak({}, '2027-01-01')).toBe(0)
  })
})
