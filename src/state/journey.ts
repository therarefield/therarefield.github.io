import { promptData } from '../data/index.ts'
import { dailyPromptIds } from '../game/daily.ts'
import { applyStep, isComplete, newDailyRun, nextRound } from '../game/dailyRun.ts'
import {
  applyEndless, landRun, logRound, newEndlessRun, nextEndless, usedAnswers, type EndlessMode, type EndlessRun,
} from '../game/endless.ts'
import { confirmRound, expireRound, guessRound, type ActiveRound, type Step } from '../game/round.ts'
import type { Prompt, RoundResult } from '../game/types.ts'
import { getRuns, saveRun, type DailyRuns } from './dailyStore.ts'
import { endlessStore, type Endless } from './endlessStore.ts'

/** Which flight is on screen. */
export type Ticket = { mode: 'daily'; date: string } | { mode: EndlessMode }

/** What every mode has in common, so one set of screens can fly them all. */
export interface Journey {
  ticket: Ticket
  id: string
  rounds: RoundResult[]
  /** The prompt on screen, or null between prompts. */
  current: ActiveRound | null
  over: boolean
  /** Daily only: how many prompts there are in all. */
  length?: number
}

export function findJourney(ticket: Ticket, daily: DailyRuns, endless: Endless): Journey | undefined {
  if (ticket.mode === 'daily') {
    const run = daily[ticket.date]
    return run && {
      ticket, id: run.date, rounds: run.rounds, current: run.current, over: isComplete(run), length: run.promptIds.length,
    }
  }
  const run = endless.runs[ticket.mode]
  return run && { ticket, id: run.id, rounds: run.rounds, current: run.current, over: run.over }
}

function saveEndless(run: EndlessRun, flown: boolean): void {
  const { runs, log } = endlessStore.get()
  endlessStore.set({ runs: { ...runs, [run.mode]: run }, log: flown ? logRound(log, run) : log })
}

/** Starts a new Endless run, replacing the last one of that mode. */
export function takeOff(mode: EndlessMode, timed: boolean): void {
  const { prompts } = promptData()
  const best = endlessStore.get().log.best[mode]
  saveEndless(nextEndless(newEndlessRun(crypto.randomUUID?.() ?? `${Date.now()}`, mode, timed, best), prompts, Date.now()), false)
}

/** Opens the next prompt; for the daily, also takes off. */
export function advance(ticket: Ticket): void {
  const { prompts, releases } = promptData()
  if (ticket.mode === 'daily') {
    const { date } = ticket
    saveRun(nextRound(getRuns()[date] ?? newDailyRun(date, dailyPromptIds(date, prompts, releases)), Date.now()))
  } else {
    const run = endlessStore.get().runs[ticket.mode]
    if (run) saveEndless(nextEndless(run, prompts, Date.now()), false)
  }
}

type Move = (round: ActiveRound, prompt: Prompt, now: number, used?: ReadonlySet<string>) => Step

function play(ticket: Ticket, move: Move): void {
  const run = ticket.mode === 'daily' ? getRuns()[ticket.date] : endlessStore.get().runs[ticket.mode]
  const prompt = run?.current && promptData().promptById.get(run.current.promptId)
  if (!run?.current || !prompt) return
  if ('mode' in run) {
    const step = move(run.current, prompt, Date.now(), usedAnswers(run.rounds, prompt.id))
    saveEndless(applyEndless(run, step), step.done)
  } else {
    saveRun(applyStep(run, move(run.current, prompt, Date.now())))
  }
}

export const guess = (ticket: Ticket, text: string): void =>
  play(ticket, (round, prompt, now, used) => guessRound(round, prompt, text, now, used))
export const confirm = (ticket: Ticket, choice: string | null): void =>
  play(ticket, (round, prompt, now, used) => confirmRound(round, prompt, choice, now, used))
export const expire = (ticket: Ticket): void => play(ticket, (round, _prompt, now) => expireRound(round, now))

/** Ends an Endless run on purpose. */
export function land(mode: EndlessMode): void {
  const run = endlessStore.get().runs[mode]
  if (run) saveEndless(landRun(run), false)
}
