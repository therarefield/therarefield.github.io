import type { ReactNode } from 'react'
import type { TierId } from '../game/types.ts'

const SHAPES: Record<TierId | 'turbulence', ReactNode> = {
  pigeon: (
    <>
      <path d="M4 9.5 7 8a3.2 3.2 0 0 1 6 1l6.5 5.5-5 .3C13 17.5 8 17.6 7 13Z" />
      <path d="M10 17.2V20m3-3v3" />
    </>
  ),
  kite: <path d="M14 3 6 8l3 9 9-6ZM14 3 9 17M6 8l12 3M9 17c-3 0-1 3-5 3.5" />,
  cloudbreaker: <path d="M6 18a3.5 3.5 0 0 1 0-7 5 5 0 0 1 9.5-1.5A4.3 4.3 0 0 1 18 18ZM12 6V3M6 7 4.500 5.500M18 7l1.500-1.500" />,
  jetstream: <path d="M3 8h11a2.500 2.500 0 1 0-2.500-2.500M3 12h16M3 16h9a2.500 2.500 0 1 1-2.500 2.500" />,
  aurora: <path d="M4 19c0-6 3-5 3-13M10 20c0-6 3-7 3-15M16 19c0-5 4-6 4-12M4 19c3-2 4 2 6 1s4-2 6-1" />,
  outOfThisWorld: (
    <>
      <path d="m12 5 1.900 4.600 5 .400-3.800 3.200 1.200 4.800-4.300-2.600L7.700 18l1.200-4.800L5.100 10l5-.4Z" />
      <path d="M2.500 17.500C6 21 19 13 21.500 6.500" />
    </>
  ),
  turbulence: <path d="m3 8 4-3 4 5 4-5 6 4M3 15l4-3 4 5 4-5 6 4" />,
}

/** Decorative: always shown next to the tier's name. */
export function TierIcon({ tier }: { tier: TierId | 'turbulence' }) {
  return (
    <svg className="tier-icon" viewBox="0 0 24 24" aria-hidden="true">
      {SHAPES[tier]}
    </svg>
  )
}
