import { OUTCOMES, dailyStats } from '../game/stats.ts'
import { getTier, tierFill } from '../game/tiers.ts'
import type { DailyRuns } from '../state/dailyStore.ts'
import type { Endless } from '../state/endlessStore.ts'
import { metres, plural } from './format.ts'
import { TierIcon } from './TierIcon.tsx'

interface Props {
  runs: DailyRuns
  endless: Endless
  streak: number
  onBack: () => void
}

/** Everything flown so far, from what this browser remembers. */
export function Logbook({ runs, endless: { log }, streak, onBack }: Props) {
  const s = dailyStats(runs)
  const most = Math.max(1, ...Object.values(s.outcomes))
  const figures = [
    ['Flights', s.flights],
    ['Streak', plural(streak, 'day')],
    ['Longest streak', plural(s.longestStreak, 'day')],
    ['Best altitude', metres(s.bestAltitude)],
    ['Average altitude', metres(s.averageAltitude)],
    ['Reached space', s.spaceFlights === 1 ? 'once' : s.spaceFlights ? `${s.spaceFlights} times` : 'not yet'],
  ]
  return (
    <main className="page results logbook">
      <div className="panel">
        <h1>Logbook</h1>
        <section>
          <h2>Daily Ascent</h2>
          {s.flights === 0 ? (
            <p>Finish a Daily Ascent and it will be logged here.</p>
          ) : (
            <>
              <dl className="figures">
                {figures.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <h3>Your answers</h3>
              <ul className="spread">
                {OUTCOMES.map((o) => {
                  const tier = o === 'turbulence' ? null : getTier(o)
                  return (
                    <li key={o}>
                      <TierIcon tier={o} />
                      <span>{tier?.name ?? 'Turbulence'}</span>
                      <i><b style={{ width: `${(s.outcomes[o] / most) * 100}%`, background: tier ? tierFill(tier) : undefined }} /></i>
                      <strong>{s.outcomes[o]}</strong>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>
        <section>
          <h2>Endless Sky</h2>
          {(['survival', 'free'] as const).map((mode) => {
            const best = log.best[mode]
            return (
              <p key={mode}>
                {mode === 'survival' ? 'Survival' : 'Free Flight'}:{' '}
                {best.answers > 0 ? <><strong>{metres(best.altitude)}</strong> best, <strong>{plural(best.answers, 'answer')}</strong> longest</> : 'not flown yet'}
              </p>
            )
          })}
        </section>
        <p className="note">The logbook lives in this browser. Clearing its data clears your flights.</p>
        <button className="primary" autoFocus onClick={onBack}>Back</button>
      </div>
    </main>
  )
}
