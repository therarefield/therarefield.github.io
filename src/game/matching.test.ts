import { describe, expect, it } from 'vitest'
import { promptById, prompts } from '../data/index.ts'
import { editDistance, matchAnswer } from './matching.ts'
import { exactKey, looseKey, normalise } from './normalise.ts'
import type { Prompt } from './types.ts'

const ask = (id: string, guess: string) => {
  const r = matchAnswer(promptById.get(id)!, guess)
  if (r.kind === 'ambiguous') return { kind: r.kind, names: r.answers.map((a) => a.name).sort() }
  if (r.kind === 'unknown') return { kind: r.kind }
  return { kind: r.kind, name: r.answer.name }
}
const match = (name: string) => ({ kind: 'match', name })

describe('normalise', () => {
  it.each([
    ['  The GAMBIA ', 'gambia'],
    ["Côte d'Ivoire", 'cote divoire'],
    ['Guinea-Bissau', 'guinea bissau'],
    ['Tórshavn', 'torshavn'],
    ['St. Moritz', 'saint moritz'],
    ['Łódź & Ærø', 'lodz and aero'],
    ['!!!', ''],
    ['The', 'the'],
    ['C#', 'c sharp'],
    ['C++', 'c plus plus'],
  ])('%s → %s', (input, output) => expect(normalise(input)).toBe(output))

  it('folds simple plurals only', () => {
    expect(looseKey('Cherries')).toBe(looseKey('cherry'))
    expect(looseKey('foxes')).toBe(looseKey('fox'))
    expect(looseKey('Roses')).toBe(looseKey('rose'))
    expect(looseKey('buses')).toBe(looseKey('bus'))
    expect(looseKey('horses')).toBe(looseKey('horse'))
    expect(looseKey('Cyprus')).toBe('cyprus')
    expect(exactKey('hot dog')).toBe(exactKey('hotdog'))
  })
})

it('counts neighbouring swaps as one edit', () => {
  expect(editDistance('zambai', 'zambia')).toBe(1)
  expect(editDistance('kitten', 'sitting')).toBe(3)
  expect(editDistance('', 'abc')).toBe(3)
})

describe('matchAnswer', () => {
  it('accepts every name and alias of every prompt', () => {
    for (const prompt of prompts) {
      for (const answer of prompt.answers) {
        for (const label of [answer.name, ...(answer.aliases ?? [])]) {
          const result = matchAnswer(prompt, label.toUpperCase())
          expect(result, `${prompt.id}: ${label}`).toMatchObject({ kind: 'match', answer: { name: answer.name } })
        }
      }
    }
  })

  it('prefers exact answers over similar ones', () => {
    expect(ask('african-countries', 'niger')).toEqual(match('Niger'))
    expect(ask('african-countries', 'Nigeria')).toEqual(match('Nigeria'))
    expect(ask('african-countries', 'guinea')).toEqual(match('Guinea'))
    expect(ask('shakespeare-plays', 'richard ii')).toEqual(match('Richard II'))
  })

  it('accepts articles, accents, plurals and aliases', () => {
    expect(ask('african-countries', 'the ivory coast')).toEqual(match('Ivory Coast'))
    expect(ask('wild-cats', 'snow leopards')).toEqual(match('Snow leopard'))
    expect(ask('wild-cats', 'a puma')).toEqual(match('Cougar'))
    expect(ask('chemical-elements', 'aluminum')).toEqual(match('Aluminium'))
  })

  it('forgives small typos in longer words', () => {
    expect(ask('african-countries', 'Madagasgar')).toEqual(match('Madagascar'))
    expect(ask('african-countries', 'Zimbabwae')).toEqual(match('Zimbabwe'))
    expect(ask('beatles-songs', 'elenor rigby')).toEqual(match('Eleanor Rigby'))
  })

  it('never forgives typos in short words', () => {
    expect(ask('african-countries', 'Mala')).toEqual({ kind: 'unknown' })
    expect(ask('greek-letters', 'ota')).toEqual({ kind: 'unknown' })
  })

  it('asks when a typo fits two answers', () => {
    expect(ask('shakespeare-plays', 'Henri VI part 1')).toEqual({
      kind: 'ambiguous', names: ['Henry IV, Part 1', 'Henry VI, Part 1'],
    })
    expect(ask('us-states', 'Norh Dakota')).toEqual(match('North Dakota'))
    expect(ask('us-states', 'Soth Carolina')).toEqual({
      kind: 'ambiguous', names: ['North Carolina', 'South Carolina'],
    })
  })

  it('asks when a guess honestly fits several answers', () => {
    expect(ask('us-presidents', 'bush')).toEqual({
      kind: 'ambiguous', names: ['George H. W. Bush', 'George W. Bush'],
    })
    expect(ask('african-countries', 'congo')).toEqual({
      kind: 'ambiguous', names: ['DR Congo', 'Republic of the Congo'],
    })
  })

  it('asks about a near miss but never hints from afar', () => {
    expect(ask('african-countries', 'Madegazkar')).toEqual({ kind: 'didYouMean', name: 'Madagascar' })
    for (const guess of ['', '   ', '?', 'mad', 'France', 'asdfghjkl', 'New']) {
      expect(ask('african-countries', guess)).toEqual({ kind: 'unknown' })
    }
  })

  it('never treats a number as a typo', () => {
    expect(ask('beatles-songs', 'Revolution 7')).toEqual({ kind: 'unknown' })
    expect(ask('best-picture-winners', '13 Years a Slave')).toEqual({ kind: 'unknown' })
  })
})

describe('optional words', () => {
  const rivers: Prompt = {
    id: 'r', text: 'r', category: 'geography', optional: ['river'],
    answers: [
      { name: 'Thames', tier: 'pigeon' }, { name: 'River Cam', tier: 'kite' }, { name: 'Red River', tier: 'kite' },
    ],
  }
  it.each([['River Thames', 'Thames'], ['thames river', 'Thames'], ['Cam', 'River Cam'], ['cam river', 'River Cam'], ['Red', 'Red River']])(
    'accepts %s as %s', (guess, name) => {
      expect(matchAnswer(rivers, guess)).toMatchObject({ kind: 'match', answer: { name } })
    })
  it('still needs more than the optional word', () => {
    expect(matchAnswer(rivers, 'river').kind).toBe('unknown')
  })
})
