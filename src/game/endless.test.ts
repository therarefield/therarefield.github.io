import { describe, expect, it } from 'vitest'
import { prompts } from '../data/index.ts'
import {
  applyEndless, balloonsLeft, emptyLogbook, landRun, logRound, newEndlessRun, nextEndless, survivalRoundMs,
  usedAnswers, type EndlessRun,
} from './endless.ts'
import { confirmRound, expireRound, guessRound } from './round.ts'
import type { Prompt, RoundResult, TierId } from './types.ts'

const none = { altitude: 0, answers: 0 }
const hit = (tier: TierId, answer = 'x', promptId = 'p'): RoundResult => ({ kind: 'answered', promptId, guess: answer, answer, tier })
const miss: RoundResult = { kind: 'turbulence', promptId: 'p', guess: null, reason: 'timeout' }
const play = (run: EndlessRun, result: RoundResult) => applyEndless(run, { done: true, result })

describe('Survival', () => {
  it('loses a balloon to Turbulence and mends one with Aurora or better, up to 3', () => {
    expect(balloonsLeft([])).toBe(3)
    expect(balloonsLeft([miss, miss])).toBe(1)
    expect(balloonsLeft([miss, miss, hit('aurora')])).toBe(2)
    expect(balloonsLeft([miss, hit('jetstream')])).toBe(2)
    expect(balloonsLeft([hit('outOfThisWorld'), hit('aurora'), miss])).toBe(2)
  })

  it('takes a second off the fuel every 5 prompts, never below 12', () => {
    expect([0, 4, 5, 10, 64, 65, 500].map(survivalRoundMs)).toEqual([25, 25, 24, 23, 13, 12, 12].map((s) => s * 1000))
  })

  it('ends when the last balloon goes', () => {
    let run = newEndlessRun('a', 'survival', false, none)
    for (let i = 0; i < 3; i++) {
      run = nextEndless(run, prompts, 0)
      expect(run.over).toBe(false)
      run = applyEndless(run, expireRound(run.current!, run.current!.deadline))
    }
    expect(run.over).toBe(true)
    expect(nextEndless(run, prompts, 0)).toBe(run)
  })
})

describe('Free Flight', () => {
  it('never ends by itself and can fly without a timer', () => {
    let run = nextEndless(newEndlessRun('a', 'free', false, none), prompts, 0)
    expect(run.current!.durationMs).toBeNull()
    expect(expireRound(run.current!, 1e13).done).toBe(false)
    run = play(play(play(play(run, miss), miss), miss), miss)
    expect(run.over).toBe(false)
    expect(landRun(nextEndless(run, prompts, 0))).toMatchObject({ over: true, current: null, rounds: { length: 4 } })
    expect(nextEndless(newEndlessRun('a', 'free', true, none), prompts, 0).current!.durationMs).toBe(25_000)
  })
})

describe('the shuffled deck', () => {
  it('uses every prompt once per pass and never twice in a row', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
      let run = newEndlessRun(id, 'free', false, none)
      const seen: string[] = []
      for (let i = 0; i < prompts.length * 3; i++) {
        run = nextEndless(run, prompts, 0)
        seen.push(run.current!.promptId)
        run = play(run, { ...miss, promptId: run.current!.promptId })
      }
      for (let pass = 0; pass < 3; pass++) {
        expect(new Set(seen.slice(pass * prompts.length, (pass + 1) * prompts.length)).size).toBe(prompts.length)
      }
      expect(seen.every((p, i) => p !== seen[i - 1])).toBe(true)
    }
  })

  it('drops prompts with nothing left to say, and ends when all are spent', () => {
    const tiny = (id: string): Prompt => ({ id, text: id, category: 'food', answers: [{ name: 'Only', tier: 'kite' }] })
    let run = newEndlessRun('a', 'free', false, none)
    const pool = [tiny('one'), tiny('two')]
    for (let i = 0; i < 2; i++) {
      run = nextEndless(run, pool, 0)
      run = play(run, hit('kite', 'Only', run.current!.promptId))
    }
    expect(nextEndless(run, pool, 0).over).toBe(true)
  })
})

describe('answers already used in a run', () => {
  const africa = prompts.find((p) => p.id === 'african-countries')!
  const open = { promptId: africa.id, deadline: 25_000, durationMs: 25_000, rejected: null, confirming: null }
  const used = usedAnswers([hit('jetstream', 'Togo', africa.id), hit('kite', 'DR Congo', africa.id), hit('kite', 'Chad', 'other')], africa.id)

  it('turns them away without using the retry', () => {
    const step = guessRound(open, africa, 'togo', 0, used)
    expect(step).toMatchObject({ done: false, round: { repeated: 'Togo', rejected: null } })
    if (step.done) return
    const missed = guessRound(step.round, africa, 'France', 0, used)
    expect(missed).toMatchObject({ done: false, round: { rejected: 'France' } })
    expect(missed.done || missed.round.repeated).toBeUndefined()
    expect(guessRound(step.round, africa, 'Chad', 0, used)).toMatchObject({ done: true, result: { answer: 'Chad' } })
  })

  it('also after choosing from "Which one did you mean?"', () => {
    const asked = guessRound(open, africa, 'Congo', 0, used)
    if (asked.done) throw new Error('should ask')
    expect(confirmRound(asked.round, africa, 'DR Congo', 1, used)).toMatchObject({
      done: false, round: { repeated: 'DR Congo', confirming: null, rejected: null },
    })
  })
})

it('keeps the best of each mode and a list of rare finds', () => {
  const fly = (mode: 'survival' | 'free', rounds: RoundResult[]) => {
    let run = newEndlessRun('a', mode, false, none)
    for (const r of rounds) log = logRound(log, (run = play(run, r)))
  }
  let log = emptyLogbook()
  fly('survival', [hit('aurora', 'A'), hit('outOfThisWorld', 'B'), miss, hit('pigeon', 'C'), hit('aurora', 'D')])
  expect(log.best).toEqual({ survival: { altitude: 280 * 150, answers: 4 }, free: none })
  expect(log.finds.map((f) => f.answer)).toEqual(['B', 'D', 'A'])
  fly('survival', [hit('aurora', 'A')])
  expect(log.best.survival.answers).toBe(4)
  expect(log.finds.map((f) => f.answer)).toEqual(['B', 'A', 'D'])
})
