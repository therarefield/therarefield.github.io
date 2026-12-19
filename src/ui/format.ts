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
export function whereabouts(m: number): string {
  if (m <= 0) return 'Still on the grass'
  if (m < 12_000) return 'Over the meadow'
  if (m < 50_000) return 'Above the clouds'
  if (m < 85_000) return 'In the deep indigo'
  if (m < 100_000) return 'Among the auroras'
  return 'In outer space'
}
