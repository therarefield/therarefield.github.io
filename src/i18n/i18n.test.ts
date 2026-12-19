import { describe, expect, it } from 'vitest'
import { prompts } from '../data/all.ts'
import { placeNumber, PLACES } from '../game/places.ts'
import { shareText } from '../game/share.ts'
import { cs, plural } from './cs.ts'
import { en } from './en.ts'
import { placeLabel } from './index.ts'
import { promptsCs } from './prompts.cs.ts'

const days = (n: number) => plural(n, 'den', 'dny', 'dní')

describe('Czech', () => {
  it('counts in three forms', () => {
    expect([0, 1, 2, 4, 5, 11, 12, 21, 22, 101].map(days)).toEqual(['dní', 'den', 'dny', 'dny', 'dní', 'dní', 'dní', 'dní', 'dní', 'dní'])
    expect([1, 3, 5].map(cs.log.days)).toEqual(['1 den', '3 dny', '5 dní'])
    expect([1, 3, 5].map((n) => cs.homeCard.underWay(0, n))).toEqual([
      'Výška 0 m, zbývá 1 otázka.', 'Výška 0 m, zbývají 3 otázky.', 'Výška 0 m, zbývá 5 otázek.'])
    expect([1, 2].map(cs.flight.burst)).toEqual(['Balónek praskl, zbývá 1', 'Balónek praskl, zbývají 2'])
    expect([1, 39].map((n) => cs.results.after('U Neptunu', n))).toEqual(['U Neptunu, po 1 odpovědi.', 'U Neptunu, po 39 odpovědích.'])
  })
  it('translates every prompt, and nothing that is gone', () => {
    expect(Object.keys(promptsCs).sort()).toEqual(prompts.map((p) => p.id).sort())
  })
  it('writes a shared result', () => {
    const rounds = [{ kind: 'answered', promptId: 'x', guess: 'x', answer: 'x', tier: 'aurora' }] as const
    expect(shareText({ title: cs.date('2026-12-19'), height: 'H', where: 'Nad mraky', rounds, streak: 3 }, cs))
      .toBe('Rarefied: sobota 19. prosince\nH. Nad mraky.\n▇\nVzácné úlovky: 1 Polární záře\nSérie: 3 dny')
  })
})

it.each([['en', en], ['cs', cs]] as const)('names every place in %s', (_, t) => {
  for (let i = 0; i < 500; i++) {
    const [name, where] = placeLabel(t, placeNumber(i))
    expect(name && where, `${i}`).toBeTruthy()
    expect(name + where).not.toContain('undefined')
  }
  expect(Object.keys(t.places)).toEqual(PLACES.map((p) => p.name))
})
