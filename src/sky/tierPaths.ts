import type { Outcome } from '../game/stats.ts'

/** Line icons on a 24 by 24 grid, drawn by both the page and the canvas. */
export const TIER_PATHS: Record<Outcome, string> = {
  pigeon: 'M4 9.5 7 8a3.2 3.2 0 0 1 6 1l6.5 5.5-5 .3C13 17.5 8 17.6 7 13Z M10 17.2V20m3-3v3',
  kite: 'M14 3 6 8l3 9 9-6ZM14 3 9 17M6 8l12 3M9 17c-3 0-1 3-5 3.5',
  cloudbreaker: 'M6 18a3.5 3.5 0 0 1 0-7 5 5 0 0 1 9.5-1.5A4.3 4.3 0 0 1 18 18ZM12 6V3M6 7 4.5 5.5M18 7l1.5-1.5',
  jetstream: 'M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 12h16M3 16h9a2.5 2.5 0 1 1-2.5 2.5',
  aurora: 'M4 19c0-6 3-5 3-13M10 20c0-6 3-7 3-15M16 19c0-5 4-6 4-12M4 19c3-2 4 2 6 1s4-2 6-1',
  outOfThisWorld: 'm12 5 1.9 4.6 5 .4-3.8 3.2 1.2 4.8-4.3-2.6L7.7 18l1.2-4.8L5.1 10l5-.4Z M2.5 17.5C6 21 19 13 21.5 6.5',
  turbulence: 'm3 8 4-3 4 5 4-5 6 4M3 15l4-3 4 5 4-5 6 4',
}
