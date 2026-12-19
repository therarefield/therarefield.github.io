import { placeIndex, placeNumber } from '../game/places.ts'

export const metres = (m: number): string => `${m.toLocaleString('en')} m`

export const longDate = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  })

export function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
}

/** Where a given altitude puts you, in words. */
export const whereabouts = (m: number): string => (m <= 0 ? 'Still on the grass' : placeNumber(placeIndex(m)).where)
export const plural = (n: number, one: string): string => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`
