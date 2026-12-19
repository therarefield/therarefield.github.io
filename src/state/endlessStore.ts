import { emptyLogbook, type Best, type EndlessMode, type EndlessRun, type Logbook } from '../game/endless.ts'
import { createStore, isObject } from './persist.ts'

export interface Endless {
  /** The latest run of each mode, flying or landed. */
  runs: Partial<Record<EndlessMode, EndlessRun>>
  log: Logbook
}

const isBest = (v: unknown): v is Best => isObject(v) && typeof v.altitude === 'number' && typeof v.answers === 'number'
const isRun = (v: unknown): v is EndlessRun =>
  isObject(v) && typeof v.id === 'string' && Array.isArray(v.deck) && Array.isArray(v.rounds) && isBest(v.before)

export const endlessStore = createStore<Endless>('rarefied:endless:v1', (data) => {
  const { runs, log } = isObject(data) ? data : {}
  const value: Endless = { runs: {}, log: emptyLogbook() }
  for (const mode of ['survival', 'free'] as const) {
    if (isObject(runs) && isRun(runs[mode])) value.runs[mode] = runs[mode]
    if (isObject(log) && isObject(log.best) && isBest(log.best[mode])) value.log.best[mode] = log.best[mode]
  }
  if (isObject(log) && Array.isArray(log.finds)) value.log.finds = log.finds
  return value
})
