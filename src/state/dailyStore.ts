import { useSyncExternalStore } from 'react'
import type { DailyRun } from '../game/dailyRun.ts'

const KEY = 'rarefied:daily:v1'
export type DailyRuns = Readonly<Record<string, DailyRun>>

const listeners = new Set<() => void>()
/** Used alone when storage is blocked, as in some private windows. */
let memory: string | null = null
let cached: { raw: string | null; runs: DailyRuns } = { raw: null, runs: {} }

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY) ?? memory
  } catch {
    return memory
  }
}

const isRun = (v: unknown): v is DailyRun => {
  const run = v as DailyRun | null
  return typeof run === 'object' && run !== null && typeof run.date === 'string' &&
    Array.isArray(run.promptIds) && Array.isArray(run.rounds)
}

function parse(raw: string | null): DailyRuns {
  try {
    const data: unknown = JSON.parse(raw ?? '{}')
    if (typeof data !== 'object' || data === null) return {}
    return Object.fromEntries(Object.entries(data).filter(([, run]) => isRun(run)))
  } catch {
    return {}
  }
}

/** Always reads storage, so a second tab cannot replay a finished flight. */
export function getRuns(): DailyRuns {
  const raw = readRaw()
  if (raw !== cached.raw) cached = { raw, runs: parse(raw) }
  return cached.runs
}

export function saveRun(run: DailyRun): void {
  const raw = JSON.stringify({ ...getRuns(), [run.date]: run })
  memory = raw
  try {
    localStorage.setItem(KEY, raw)
  } catch {
    // Storage is full or blocked: this visit still works from memory.
  }
  for (const notify of listeners) notify()
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify)
  window.addEventListener('storage', notify)
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', notify)
  }
}

export const useDailyRuns = (): DailyRuns => useSyncExternalStore(subscribe, getRuns)
