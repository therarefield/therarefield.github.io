import { promptById, prompts, releases } from '../data/index.ts'
import { dailyPromptIds } from '../game/daily.ts'
import { applyStep, newDailyRun, nextRound, type DailyRun } from '../game/dailyRun.ts'
import { confirmRound, expireRound, guessRound, type ActiveRound, type Step } from '../game/round.ts'
import type { Prompt } from '../game/types.ts'
import { getRuns, saveRun } from './dailyStore.ts'

/** Takes off, or opens the next prompt of a flight already under way. */
export function advance(date: string): void {
  const run: DailyRun = getRuns()[date] ?? newDailyRun(date, dailyPromptIds(date, prompts, releases))
  saveRun(nextRound(run, Date.now()))
}

function play(date: string, move: (round: ActiveRound, prompt: Prompt, now: number) => Step): void {
  const run = getRuns()[date]
  const prompt = run?.current && promptById.get(run.current.promptId)
  if (!run?.current || !prompt) return
  saveRun(applyStep(run, move(run.current, prompt, Date.now())))
}

export const guess = (date: string, text: string): void =>
  play(date, (round, prompt, now) => guessRound(round, prompt, text, now))
export const confirm = (date: string, choice: string | null): void =>
  play(date, (round, prompt, now) => confirmRound(round, prompt, choice, now))
export const expire = (date: string): void => play(date, (round, _prompt, now) => expireRound(round, now))
