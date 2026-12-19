import { describe, expect, it } from 'vitest'
import { prompts } from '../data/all.ts'
import { en } from '../i18n/en.ts'
import type { DailyRun } from './dailyRun.ts'
import { shareText } from './share.ts'
import { dailyStats } from './stats.ts'
import { rarestAnswers } from './suggest.ts'
import type { RoundResult, TierId } from './types.ts'

const said = (tier: TierId): RoundResult => ({ kind: 'answered', promptId: 'secret-prompt', guess: 'secretguess', answer: 'Secret Answer', tier })
const miss: RoundResult = { kind: 'turbulence', promptId: 'secret-prompt', guess: 'secretguess', reason: 'invalid' }
const flight = (date: string, rounds: RoundResult[], length = rounds.length): DailyRun =>
  ({ date, promptIds: Array(length).fill('x'), rounds, current: null })
const log = (...runs: DailyRun[]) => Object.fromEntries(runs.map((r) => [r.date, r]))

describe('rarestAnswers', () => {
  it('offers rare answers to every prompt, never the one given', () => {
    for (const p of prompts) {
      const first = rarestAnswers(p)
      expect(first, p.id).toHaveLength(3)
      expect(rarestAnswers(p, first[0]), p.id).not.toContain(first[0])
      expect(p.answers.find((a) => a.name === first[0])!.tier).toBe('outOfThisWorld')
    }
  })
})

describe('shareText', () => {
  const details = { title: 'Saturday 19 December', height: '29,250 m', where: 'Above the clouds' }
  it('draws the flight without giving anything away', () => {
    const text = shareText({ ...details, rounds: [said('pigeon'), miss, said('outOfThisWorld'), said('aurora')], streak: 3, link: 'https://example.com/' }, en)
    expect(text).toBe(
      'Rarefied: Saturday 19 December\n29,250 m. Above the clouds.\n▁ × █ ▇\nRare finds: 1 Out of This World, 1 Aurora\nStreak: 3 days\nhttps://example.com/')
    expect(text.toLowerCase()).not.toContain('secret')
  })
  it('leaves out what there is nothing to say about', () => {
    expect(shareText({ ...details, rounds: [miss], streak: 1, link: null }, en)).toBe('Rarefied: Saturday 19 December\n29,250 m. Above the clouds.\n×')
    expect(shareText({ ...details, rounds: Array(21).fill(miss) }, en).split('\n')).toHaveLength(2)
  })
})

describe('dailyStats', () => {
  it('starts from nothing', () => {
    expect(dailyStats({})).toMatchObject({ flights: 0, bestAltitude: 0, averageAltitude: 0, longestStreak: 0 })
  })
  it('counts finished flights only', () => {
    const s = dailyStats(log(flight('2026-12-01', [said('pigeon'), miss]), flight('2026-12-02', [said('aurora')], 7)))
    expect(s).toMatchObject({ flights: 1, bestAltitude: 1500, averageAltitude: 1500, spaceFlights: 0 })
    expect(s.outcomes).toMatchObject({ pigeon: 1, turbulence: 1, aurora: 0 })
  })
  it('finds the longest streak, across months and whatever the order', () => {
    const days = ['2027-01-01', '2026-12-30', '2026-12-31', '2026-12-10', '2026-12-11', '2027-01-03']
    expect(dailyStats(log(...days.map((d) => flight(d, [miss])))).longestStreak).toBe(3)
  })
})
