import type { DailyRun } from '../game/dailyRun.ts'
import { createStore, isObject } from './persist.ts'

export type DailyRuns = Readonly<Record<string, DailyRun>>

const isRun = (v: unknown): v is DailyRun =>
  isObject(v) && typeof v.date === 'string' && Array.isArray(v.promptIds) && Array.isArray(v.rounds)

const store = createStore<DailyRuns>('rarefied:daily:v1', (data) =>
  Object.fromEntries(Object.entries(isObject(data) ? data : {}).filter((e): e is [string, DailyRun] => isRun(e[1]))))

export const getRuns = store.get
export const saveRun = (run: DailyRun): void => store.set({ ...getRuns(), [run.date]: run })
export const useDailyRuns = store.use
