import { matchAnswer } from './matching.ts'
import { exactKey } from './normalise.ts'
import type { Prompt, RoundResult } from './types.ts'

/** Minimum time to answer "Did you mean...?", even if the fuel is nearly gone. */
export const CONFIRM_GRACE_MS = 6_000

/** A prompt being answered. Plain data, so it survives a refresh. */
export interface ActiveRound {
  promptId: string
  /** Wall-clock time, so reloading the page never buys extra seconds. */
  deadline: number
  durationMs: number
  /** The first guess we could not place. Its presence means the retry is in use. */
  rejected: string | null
  /** Set while the player chooses between possible answers. */
  confirming: { guess: string; options: string[] } | null
}

export type Step = { done: false; round: ActiveRound } | { done: true; result: RoundResult }

const open = (round: ActiveRound): Step => ({ done: false, round })
const turbulence = (round: ActiveRound, guess: string | null, reason: 'invalid' | 'timeout'): Step => ({
  done: true,
  result: { kind: 'turbulence', promptId: round.promptId, guess, reason },
})

export const openRound = (promptId: string, now: number, durationMs: number): ActiveRound => ({
  promptId,
  deadline: now + durationMs,
  durationMs,
  rejected: null,
  confirming: null,
})

export const timeLeft = (round: ActiveRound, now: number): number =>
  Math.min(round.durationMs, Math.max(0, round.deadline - now))

export function expireRound(round: ActiveRound, now: number): Step {
  if (now < round.deadline) return open(round)
  return turbulence(round, round.confirming?.guess ?? null, 'timeout')
}

function reject(round: ActiveRound, guess: string): Step {
  if (round.rejected === null) return open({ ...round, rejected: guess, confirming: null })
  // Pressing Enter twice on the same text must not burn the retry.
  if (exactKey(guess) === exactKey(round.rejected)) return open({ ...round, confirming: null })
  return turbulence(round, guess, 'invalid')
}

export function guessRound(round: ActiveRound, prompt: Prompt, text: string, now: number): Step {
  if (now >= round.deadline) return expireRound(round, now)
  const guess = text.trim()
  if (!exactKey(guess) || round.confirming) return open(round)

  const match = matchAnswer(prompt, guess)
  switch (match.kind) {
    case 'match': {
      const { name, tier } = match.answer
      return { done: true, result: { kind: 'answered', promptId: round.promptId, guess, answer: name, tier } }
    }
    case 'unknown':
      return reject(round, guess)
    case 'didYouMean':
    case 'ambiguous': {
      const answers = match.kind === 'ambiguous' ? match.answers : [match.answer]
      return open({
        ...round,
        deadline: Math.max(round.deadline, now + CONFIRM_GRACE_MS),
        confirming: { guess, options: answers.map((a) => a.name) },
      })
    }
  }
}

/** The player picked one of the offered answers, or none of them (null). */
export function confirmRound(round: ActiveRound, prompt: Prompt, choice: string | null, now: number): Step {
  if (now >= round.deadline) return expireRound(round, now)
  if (!round.confirming) return open(round)
  const { guess, options } = round.confirming
  if (choice === null) return reject(round, guess)
  const answer = options.includes(choice) && prompt.answers.find((a) => a.name === choice)
  if (!answer) return open(round)
  return {
    done: true,
    result: { kind: 'answered', promptId: round.promptId, guess, answer: answer.name, tier: answer.tier },
  }
}
