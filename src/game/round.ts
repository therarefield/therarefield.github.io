import { matchAnswer } from './matching.ts'
import { exactKey } from './normalise.ts'
import type { Answer, Prompt, RoundResult } from './types.ts'

/** Minimum time to answer "Did you mean...?", even if the fuel is nearly gone. */
export const CONFIRM_GRACE_MS = 6_000

/** A prompt being answered. Plain data, so it survives a refresh. */
export interface ActiveRound {
  promptId: string
  /** Wall-clock time, so reloading the page never buys extra seconds. */
  deadline: number
  /** Null when the prompt has no time limit. */
  durationMs: number | null
  /** The first guess we could not place. Its presence means the retry is in use. */
  rejected: string | null
  /** Set while the player chooses between possible answers. */
  confirming: { guess: string; options: string[] } | null
  /** A right answer that was already used in this run. Costs nothing but time. */
  repeated?: string | undefined
}

export type Step = { done: false; round: ActiveRound } | { done: true; result: RoundResult }

const open = (round: ActiveRound): Step => ({ done: false, round })
const turbulence = (round: ActiveRound, guess: string | null, reason: 'invalid' | 'timeout'): Step => ({
  done: true,
  result: { kind: 'turbulence', promptId: round.promptId, guess, reason },
})

export const openRound = (promptId: string, now: number, durationMs: number | null): ActiveRound => ({
  promptId,
  deadline: durationMs === null ? Number.MAX_SAFE_INTEGER : now + durationMs,
  durationMs,
  rejected: null,
  confirming: null,
})

export const timeLeft = (round: ActiveRound, now: number): number =>
  Math.min(round.durationMs ?? Infinity, Math.max(0, round.deadline - now))

export function expireRound(round: ActiveRound, now: number): Step {
  if (now < round.deadline) return open(round)
  return turbulence(round, round.confirming?.guess ?? null, 'timeout')
}

const NONE: ReadonlySet<string> = new Set()

/** Scores a recognised answer, unless this run has heard it before. */
function accept(round: ActiveRound, guess: string, { name, tier }: Answer, used: ReadonlySet<string>): Step {
  if (used.has(name)) return open({ ...round, confirming: null, repeated: name })
  return { done: true, result: { kind: 'answered', promptId: round.promptId, guess, answer: name, tier } }
}

function reject(before: ActiveRound, guess: string): Step {
  const round = { ...before, repeated: undefined }
  if (round.rejected === null) return open({ ...round, rejected: guess, confirming: null })
  // Pressing Enter twice on the same text must not burn the retry.
  if (exactKey(guess) === exactKey(round.rejected)) return open({ ...round, confirming: null })
  return turbulence(round, guess, 'invalid')
}

export function guessRound(round: ActiveRound, prompt: Prompt, text: string, now: number, used = NONE): Step {
  if (now >= round.deadline) return expireRound(round, now)
  const guess = text.trim()
  if (!exactKey(guess) || round.confirming) return open(round)

  const match = matchAnswer(prompt, guess)
  switch (match.kind) {
    case 'match':
      return accept(round, guess, match.answer, used)
    case 'unknown':
      return reject(round, guess)
    case 'didYouMean':
    case 'ambiguous': {
      const answers = match.kind === 'ambiguous' ? match.answers : [match.answer]
      return open({
        ...round,
        repeated: undefined,
        deadline: Math.max(round.deadline, now + CONFIRM_GRACE_MS),
        confirming: { guess, options: answers.map((a) => a.name) },
      })
    }
  }
}

/** The player picked one of the offered answers, or none of them (null). */
export function confirmRound(
  round: ActiveRound, prompt: Prompt, choice: string | null, now: number, used = NONE,
): Step {
  if (now >= round.deadline) return expireRound(round, now)
  if (!round.confirming) return open(round)
  const { guess, options } = round.confirming
  if (choice === null) return reject(round, guess)
  const answer = options.includes(choice) && prompt.answers.find((a) => a.name === choice)
  if (!answer) return open(round)
  return accept(round, guess, answer, used)
}
