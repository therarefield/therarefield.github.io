import { seededRng } from './rng.ts'

/** What fills the sky at a place past the edge of space. */
export type BodyKind =
  | 'moon' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'nebula'
  | 'spiral' | 'cluster' | 'twinStars' | 'ringed' | 'giant' | 'rocky'

export interface Place {
  /** Altitude where it begins, in metres. */
  at: number
  /** Short label for the altitude ladder. */
  name: string
  /** Where you are, in words. */
  where: string
  body?: BodyKind
}

/**
 * The whole climb, bottom to top. Real up to the edge of space. After that it
 * is a storybook map, with distances shrunk to fit a balloon.
 */
export const PLACES: readonly Place[] = [
  { at: 0, name: 'Meadow', where: 'Over the meadow' },
  { at: 12_000, name: 'Cloud tops', where: 'Above the clouds' },
  { at: 50_000, name: 'Indigo', where: 'In the deep indigo' },
  { at: 85_000, name: 'Auroras', where: 'Among the auroras' },
  { at: 100_000, name: 'Space', where: 'In outer space' },
  { at: 140_000, name: 'The Moon', where: 'Passing the Moon', body: 'moon' },
  { at: 190_000, name: 'Mars', where: 'Close to Mars', body: 'mars' },
  { at: 235_000, name: 'Asteroids', where: 'In the asteroid belt' },
  { at: 270_000, name: 'Jupiter', where: 'Passing Jupiter', body: 'jupiter' },
  { at: 320_000, name: 'Saturn', where: "Beside Saturn's rings", body: 'saturn' },
  { at: 370_000, name: 'Uranus', where: 'Passing Uranus', body: 'uranus' },
  { at: 415_000, name: 'Neptune', where: 'Passing Neptune', body: 'neptune' },
  { at: 460_000, name: 'Lantern Nebula', where: 'In the Lantern Nebula', body: 'nebula' },
  { at: 510_000, name: 'Thistle Nebula', where: 'In the Thistle Nebula', body: 'nebula' },
]
export const DEEP_SPACE_M = 560_000
export const SECTOR_M = 40_000

const FIRST = [
  'Copper', 'Velvet', 'Quiet', 'Amber', 'Paper', 'Silver', 'Winter', 'Marigold', 'Clockwork', 'Thimble',
  'Saffron', 'Juniper', 'Hollow', 'Porcelain', 'Midnight', 'Wandering', 'Gilded',
]
const SECOND = ['Reach', 'Drift', 'Garden', 'Stair', 'Orchard', 'Harp', 'Lanterns', 'Expanse', 'Quilt', 'Crossing', 'Spire']
const DEEP_BODIES: readonly BodyKind[] = ['spiral', 'ringed', 'nebula', 'twinStars', 'giant', 'cluster', 'rocky']

/** Deep space never ends: each sector is made up from its own number. */
export function sector(i: number): Place {
  const rng = seededRng(`sector${i}`)
  // Stepping by numbers that share no factor with the list lengths keeps
  // neighbours different and only repeats a full name after 187 sectors.
  const name = `${FIRST[(i * 5) % FIRST.length]} ${SECOND[(i * 3) % SECOND.length]}`
  // Each run of seven sectors shows every kind once, starting somewhere new.
  const step = 1 + (Math.floor(i / DEEP_BODIES.length) % 3)
  const body = DEEP_BODIES[(i * step) % DEEP_BODIES.length]!
  return { at: DEEP_SPACE_M + i * SECTOR_M, name, where: rng() < 0.5 ? `In the ${name}` : `Crossing the ${name}`, body }
}

/** Places by number, from the meadow to as far as anyone cares to count. */
export const placeNumber = (i: number): Place => PLACES[i] ?? sector(i - PLACES.length)

export function placeIndex(metres: number): number {
  if (metres >= DEEP_SPACE_M) return PLACES.length + Math.floor((metres - DEEP_SPACE_M) / SECTOR_M)
  return Math.max(0, PLACES.findLastIndex((p) => p.at <= metres))
}
