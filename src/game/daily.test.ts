import { describe, expect, it } from 'vitest'
import { prompts, releases } from '../data/index.ts'
import { dailyPromptIds, msToNextDaily, utcDate } from './daily.ts'
import { CATEGORIES, type Prompt, type Release } from './types.ts'

const day = (n: number) => utcDate(new Date(Date.UTC(2026, 11, 19 + n)))
const fake = (from: number, to: number): Prompt[] =>
  Array.from({ length: to - from }, (_, i) => ({
    id: `p${from + i}`, text: '', category: CATEGORIES[(from + i) % CATEGORIES.length]!, answers: [],
  }))
const ids = (list: Prompt[]) => list.map((p) => p.id)

describe('dailyPromptIds', () => {
  it('picks 7 distinct prompts, the same every time', () => {
    for (let n = 0; n < 60; n++) {
      const picks = dailyPromptIds(day(n), prompts, releases)
      expect(new Set(picks).size).toBe(7)
      expect(dailyPromptIds(day(n), [...prompts].reverse(), releases)).toEqual(picks)
    }
  })

  it('never repeats a prompt on consecutive days', () => {
    for (let n = 1; n < 60; n++) {
      const yesterday = new Set(dailyPromptIds(day(n - 1), prompts, releases))
      expect(dailyPromptIds(day(n), prompts, releases).filter((id) => yesterday.has(id))).toEqual([])
    }
  })

  it('rests prompts for weeks and uses all of them once the pool is large', () => {
    const pool = fake(0, 150)
    const release = [{ from: day(0), prompts: ids(pool) }]
    const last = new Map<string, number>()
    for (let n = 0; n < 100; n++) {
      for (const id of dailyPromptIds(day(n), pool, release)) {
        if (last.has(id)) expect(n - last.get(id)!).toBeGreaterThanOrEqual(21)
        last.set(id, n)
      }
    }
    expect(last.size).toBe(150)
  })

  it('keeps earlier days fixed when a release is added', () => {
    const pool = fake(0, 45)
    const before: Release[] = [{ from: day(0), prompts: ids(pool.slice(0, 20)) }]
    const after: Release[] = [...before, { from: day(10), prompts: ids(pool.slice(20)) }]
    for (let n = 0; n < 10; n++) {
      expect(dailyPromptIds(day(n), pool, after)).toEqual(dailyPromptIds(day(n), pool, before))
    }
    expect(dailyPromptIds(day(10), pool, after)).not.toEqual(dailyPromptIds(day(10), pool, before))
  })

  it('still works when the device clock is before launch', () => {
    expect(dailyPromptIds('2020-01-01', prompts, releases)).toHaveLength(7)
  })
})

it('rolls over at midnight UTC', () => {
  expect(utcDate(new Date('2026-12-19T23:59:59.999Z'))).toBe('2026-12-19')
  expect(utcDate(new Date('2026-12-20T01:00:00+02:00'))).toBe('2026-12-19')
  expect(msToNextDaily(new Date('2026-12-19T23:59:59Z'))).toBe(1000)
})
