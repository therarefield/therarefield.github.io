import { exactKey, looseKey, trimOptional } from './normalise.ts'
import { CATEGORIES, TIER_IDS, type Prompt, type Release } from './types.ts'

export const MIN_ANSWERS = 20

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** Input is untrusted JSON, so every field is checked despite the static type. */
export function validatePrompt(prompt: Prompt): string[] {
  const errors: string[] = []
  const fail = (message: string) => errors.push(`${prompt.id ?? '(no id)'}: ${message}`)

  if (!isText(prompt.id) || !/^[a-z0-9-]+$/.test(prompt.id)) fail('id must be kebab-case')
  if (!isText(prompt.text)) fail('missing text')
  if (!CATEGORIES.includes(prompt.category)) fail(`unknown category "${prompt.category}"`)
  if (!Array.isArray(prompt.answers)) {
    fail('missing answers')
    return errors
  }
  if (prompt.answers.length < MIN_ANSWERS) {
    fail(`only ${prompt.answers.length} answers, needs ${MIN_ANSWERS}`)
  }
  for (const tier of ['pigeon', 'outOfThisWorld'] as const) {
    if (!prompt.answers.some((a) => a.tier === tier)) fail(`no ${tier} answer`)
  }

  const names = new Set<string>()
  const owner = new Map<string, string>()
  for (const answer of prompt.answers) {
    if (!isText(answer.name)) {
      fail('answer without a name')
      continue
    }
    if (!TIER_IDS.includes(answer.tier)) fail(`"${answer.name}" has a missing or unknown tier`)
    if (names.has(answer.name)) fail(`duplicate answer "${answer.name}"`)
    names.add(answer.name)

    const own = new Set<string>()
    for (const label of [answer.name, ...(answer.aliases ?? [])]) {
      const exact = isText(label) ? exactKey(label) : ''
      if (!exact) {
        fail(`"${answer.name}" has an empty label`)
        continue
      }
      if (own.has(exact)) fail(`"${answer.name}" repeats the label "${label}"`)
      own.add(exact)
      for (const key of new Set([exact, looseKey(label), looseKey(trimOptional(label, prompt.optional))])) {
        const other = owner.get(key)
        if (other !== undefined && other !== answer.name) {
          fail(`"${label}" points to both "${other}" and "${answer.name}"`)
        }
        owner.set(key, answer.name)
      }
    }
  }

  for (const [guess, options] of Object.entries(prompt.shared ?? {})) {
    if (owner.has(looseKey(guess))) fail(`shared guess "${guess}" is also an answer`)
    if (new Set(options).size < 2) fail(`shared guess "${guess}" needs at least two options`)
    for (const o of options) if (!names.has(o)) fail(`shared guess "${guess}" names unknown "${o}"`)
  }
  return errors
}

export function validateAll(prompts: readonly Prompt[], releases: readonly Release[]): string[] {
  const errors = prompts.flatMap(validatePrompt)
  const ids = new Set<string>()
  for (const { id } of prompts) {
    if (ids.has(id)) errors.push(`${id}: duplicate prompt id`)
    ids.add(id)
  }
  const released = new Set<string>()
  const dates = new Set<string>()
  for (const { from, prompts: batch } of releases) {
    if (!/^\d{4}-\d\d-\d\d$/.test(from) || Number.isNaN(Date.parse(from))) {
      errors.push(`releases: bad date "${from}"`)
    }
    if (dates.has(from)) errors.push(`releases: two releases on ${from}`)
    dates.add(from)
    for (const id of batch) {
      if (!ids.has(id)) errors.push(`releases: unknown prompt "${id}"`)
      if (released.has(id)) errors.push(`releases: "${id}" is released twice`)
      released.add(id)
    }
  }
  for (const id of ids) if (!released.has(id)) errors.push(`${id}: not in any release`)
  return errors
}
