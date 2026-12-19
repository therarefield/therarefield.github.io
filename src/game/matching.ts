import { exactKey, looseKey, trimOptional } from './normalise.ts'
import type { Answer, Prompt } from './types.ts'

export type MatchResult =
  | { kind: 'match'; answer: Answer; how: 'exact' | 'plural' | 'typo' }
  /** One near miss the player has to confirm. */
  | { kind: 'didYouMean'; answer: Answer }
  /** The guess fits several answers. */
  | { kind: 'ambiguous'; answers: Answer[] }
  | { kind: 'unknown' }

interface Index {
  exact: Map<string, Answer>
  loose: Map<string, Answer>
  shared: Map<string, Answer[]>
}

const cache = new WeakMap<Prompt, Index>()

function indexOf(prompt: Prompt): Index {
  const cached = cache.get(prompt)
  if (cached) return cached
  const index: Index = { exact: new Map(), loose: new Map(), shared: new Map() }
  const byName = new Map(prompt.answers.map((a) => [a.name, a]))
  for (const answer of prompt.answers) {
    for (const label of [answer.name, ...(answer.aliases ?? [])]) {
      index.exact.set(exactKey(label), answer)
      index.loose.set(looseKey(label), answer)
      const trimmed = trimOptional(label, prompt.optional)
      if (!index.exact.has(exactKey(trimmed))) index.exact.set(exactKey(trimmed), answer)
      if (!index.loose.has(looseKey(trimmed))) index.loose.set(looseKey(trimmed), answer)
    }
  }
  for (const [guess, names] of Object.entries(prompt.shared ?? {})) {
    index.shared.set(looseKey(guess), names.flatMap((n) => byName.get(n) ?? []))
  }
  cache.set(prompt, index)
  return index
}

/** Edit distance where swapping two neighbouring letters counts as one slip. */
export function editDistance(a: string, b: string): number {
  let older: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, older[j - 2]! + 1)
      }
      row.push(best)
    }
    older = prev
    prev = row
  }
  return prev[b.length]!
}

/** Slips forgiven silently. Short words have too many neighbours to risk it. */
const forgiven = (length: number): number => (length < 5 ? 0 : length < 8 ? 1 : 2)
/** Slips close enough to ask about: the player typed at least 70% of it. */
const askable = (length: number): number => (length < 5 ? 0 : Math.floor(length * 0.3))

const digits = (s: string): string => s.replace(/\D/g, '')

export function matchAnswer(prompt: Prompt, text: string): MatchResult {
  const full = matchText(prompt, text)
  const guess = trimOptional(text, prompt.optional)
  if (guess === text || (full.kind === 'match' && full.how !== 'typo')) return full
  const trimmed = matchText(prompt, guess)
  return trimmed.kind === 'unknown' ? full : trimmed
}

function matchText(prompt: Prompt, guess: string): MatchResult {
  const exact = exactKey(guess)
  if (!exact) return { kind: 'unknown' }
  const index = indexOf(prompt)

  const hit = index.exact.get(exact)
  if (hit) return { kind: 'match', answer: hit, how: 'exact' }

  const loose = looseKey(guess)
  const several = index.shared.get(loose)
  if (several) return { kind: 'ambiguous', answers: several }

  const plural = index.loose.get(loose)
  if (plural) return { kind: 'match', answer: plural, how: 'plural' }

  const close = new Set<Answer>()
  const near = new Set<Answer>()
  const consider = (key: string, answers: Answer[]) => {
    const length = Math.min(key.length, loose.length)
    const limit = Math.max(forgiven(length), askable(length))
    if (Math.abs(key.length - loose.length) > limit) return
    // "Part 1" is never a typo for "Part 2".
    if (digits(key) !== digits(loose)) return
    const distance = editDistance(key, loose)
    for (const a of answers) {
      if (distance <= forgiven(length)) close.add(a)
      else if (distance <= askable(length)) near.add(a)
    }
  }
  for (const [key, answer] of index.loose) consider(key, [answer])
  for (const [key, answers] of index.shared) consider(key, answers)

  if (close.size === 1) return { kind: 'match', answer: [...close][0]!, how: 'typo' }
  if (close.size > 1) return { kind: 'ambiguous', answers: [...close] }
  if (near.size === 1) return { kind: 'didYouMean', answer: [...near][0]! }
  // Several distant candidates: naming them would give answers away.
  return { kind: 'unknown' }
}
