import { expect, it } from 'vitest'
import { prompts, releases } from '../data/index.ts'
import type { Prompt } from './types.ts'
import { validateAll, validatePrompt } from './validate.ts'

const good = (): Prompt => ({
  id: 'test', text: 'Name a thing', category: 'food',
  answers: Array.from({ length: 20 }, (_, i) => ({
    name: `Thing ${i}`, tier: i ? ('pigeon' as const) : ('outOfThisWorld' as const),
  })),
})
const errorsAfter = (change: (p: Prompt) => void) => {
  const p = good()
  change(p)
  return validatePrompt(p).join('\n')
}

it('passes the shipped data', () => expect(validateAll(prompts, releases)).toEqual([]))
it('passes a good prompt', () => expect(validatePrompt(good())).toEqual([]))

it('catches each kind of mistake', () => {
  expect(errorsAfter((p) => p.answers.pop())).toContain('only 19 answers')
  expect(errorsAfter((p) => (p.answers[1]!.name = 'Thing 2'))).toContain('duplicate answer')
  expect(errorsAfter((p) => (p.answers[1]!.name = 'The THING-2'))).toContain('points to both')
  expect(errorsAfter((p) => (p.answers[1]!.aliases = ['Things 2']))).toContain('points to both')
  expect(errorsAfter((p) => delete (p.answers[1] as { tier?: string }).tier)).toContain('unknown tier')
  expect(errorsAfter((p) => (p.answers[0]!.tier = 'pigeon'))).toContain('no outOfThisWorld')
  expect(errorsAfter((p) => (p.shared = { Thing: ['Thing 1', 'Nope'] }))).toContain('unknown "Nope"')
})

it('catches prompts missing from the releases', () => {
  expect(validateAll([good()], [])).toEqual(['test: not in any release'])
})
