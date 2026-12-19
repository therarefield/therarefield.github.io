import type { Outcome } from '../game/stats.ts'
import { TIER_PATHS } from '../sky/tierPaths.ts'

/** Decorative: always shown next to the tier's name. */
export function TierIcon({ tier }: { tier: Outcome }) {
  return (
    <svg className="tier-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TIER_PATHS[tier]} />
    </svg>
  )
}
