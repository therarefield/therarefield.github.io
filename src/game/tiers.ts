import type { TierId } from './types.ts'

export const METRES_PER_POINT = 150

export interface Tier {
  id: TierId
  points: number
  colour: string
  /** CSS background: the colour, or a gradient where the tier has one. */
  fill?: string
}

/** Ordered from most common to rarest. */
export const TIERS: readonly Tier[] = [
  { id: 'pigeon', points: 10, colour: '#a79d93' },
  { id: 'kite', points: 25, colour: '#f0806a' },
  { id: 'cloudbreaker', points: 45, colour: '#6db7e8' },
  { id: 'jetstream', points: 65, colour: '#2fa8a0' },
  { id: 'aurora', points: 85, colour: '#62d9a0', fill: 'linear-gradient(120deg, #6fe3a8, #8fd0d8 50%, #bda2f2)' },
  { id: 'outOfThisWorld', points: 100, colour: '#f2c14e' },
]

const byId = Object.fromEntries(TIERS.map((t) => [t.id, t])) as Record<TierId, Tier>

export const getTier = (id: TierId): Tier => byId[id]
export const tierFill = (t: Tier): string => t.fill ?? t.colour
export const tierClimb = (id: TierId): number => byId[id].points * METRES_PER_POINT
