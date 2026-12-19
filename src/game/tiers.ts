import type { TierId } from './types.ts'

export const METRES_PER_POINT = 150

export interface Tier {
  id: TierId
  name: string
  points: number
  colour: string
  /** CSS background: the colour, or a gradient where the tier has one. */
  fill?: string
  meaning: string
}

/** Ordered from most common to rarest. */
export const TIERS: readonly Tier[] = [
  { id: 'pigeon', name: 'Pigeon', points: 10, colour: '#a79d93', meaning: 'Everyone says this' },
  { id: 'kite', name: 'Kite', points: 25, colour: '#f0806a', meaning: 'Still pretty common' },
  { id: 'cloudbreaker', name: 'Cloudbreaker', points: 45, colour: '#6db7e8', meaning: 'Decent pick' },
  { id: 'jetstream', name: 'Jetstream', points: 65, colour: '#2fa8a0', meaning: 'Few people get here' },
  { id: 'aurora', name: 'Aurora', points: 85, colour: '#62d9a0', fill: 'linear-gradient(120deg, #6fe3a8, #8fd0d8 50%, #bda2f2)', meaning: 'Seriously rare' },
  { id: 'outOfThisWorld', name: 'Out of This World', points: 100, colour: '#f2c14e', meaning: 'The rarest answers' },
]

const byId = Object.fromEntries(TIERS.map((t) => [t.id, t])) as Record<TierId, Tier>

export const getTier = (id: TierId): Tier => byId[id]
export const tierFill = (t: Tier): string => t.fill ?? t.colour
export const tierClimb = (id: TierId): number => byId[id].points * METRES_PER_POINT
