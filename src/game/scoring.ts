import { getTier, METRES_PER_POINT } from './tiers.ts'
import type { RoundResult } from './types.ts'

export const DAILY_ROUNDS = 7
export const EDGE_OF_SPACE_M = 100_000

export const roundPoints = (r: RoundResult): number =>
  r.kind === 'answered' ? getTier(r.tier).points : 0

export const totalPoints = (rounds: readonly RoundResult[]): number =>
  rounds.reduce((sum, r) => sum + roundPoints(r), 0)

export const altitude = (rounds: readonly RoundResult[]): number =>
  totalPoints(rounds) * METRES_PER_POINT

export const reachedSpace = (rounds: readonly RoundResult[]): boolean =>
  altitude(rounds) >= EDGE_OF_SPACE_M
