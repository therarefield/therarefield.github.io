import { seededRng, shuffle } from './rng.ts'
import { DAILY_ROUNDS } from './scoring.ts'
import type { Prompt, Release } from './types.ts'

const DAY_MS = 86_400_000

export const utcDate = (now: Date): string => now.toISOString().slice(0, 10)
const dayNumber = (date: string): number => Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS)
const dateOf = (day: number): string => utcDate(new Date(day * DAY_MS))

/** Milliseconds until the next daily. */
export const msToNextDaily = (now: Date): number => DAY_MS - (now.getTime() % DAY_MS)

/**
 * The day's prompt ids, identical for every player.
 *
 * Replays every day since launch so each pick knows what was used recently.
 * That keeps past dailies fixed: a release only affects days from its own
 * date onward. Releases are therefore append-only, and a new one must be dated
 * after the day it is published.
 */
export function dailyPromptIds(
  date: string,
  prompts: readonly Prompt[],
  releases: readonly Release[],
  size = DAILY_ROUNDS,
): string[] {
  const ordered = [...releases].sort((a, b) => a.from.localeCompare(b.from))
  const first = ordered[0]
  if (!first) return []
  const category = new Map(prompts.map((p) => [p.id, p.category]))
  const target = dayNumber(date)
  // A device clock set before launch still gets a playable day.
  const start = Math.min(dayNumber(first.from), target)

  const lastUsed = new Map<string, number>()
  let picks: string[] = []
  for (let day = start; day <= target; day++) {
    const today = dateOf(day)
    const live = ordered.filter((r, i) => i === 0 || r.from <= today)
    const pool = shuffle(live.flatMap((r) => r.prompts).sort(), seededRng(`rarefied:${today}`))
    // Longest gap that still leaves a full day's worth of rested prompts.
    const rest = Math.max(0, Math.floor(pool.length / size) - 1)
    const used = (id: string) => lastUsed.get(id) ?? -Infinity
    const rested = pool.filter((id) => day - used(id) > rest)

    picks = []
    const perCategory = new Map<string, number>()
    const count = (id: string) => perCategory.get(category.get(id)!) ?? 0
    while (picks.length < size && rested.length) {
      let best = 0
      for (let i = 1; i < rested.length; i++) {
        const a = rested[i]!
        const b = rested[best]!
        if (count(a) < count(b) || (count(a) === count(b) && used(a) < used(b))) best = i
      }
      const [id] = rested.splice(best, 1)
      perCategory.set(category.get(id!)!, count(id!) + 1)
      picks.push(id!)
    }
    for (const id of picks) lastUsed.set(id, day)
  }
  return shuffle(picks, seededRng(`rarefied:order:${date}`))
}
