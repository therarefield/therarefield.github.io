import { OUTCOMES, dailyStats } from '../game/stats.ts'
import { getTier, tierFill } from '../game/tiers.ts'
import type { DailyRuns } from '../state/dailyStore.ts'
import type { Endless } from '../state/endlessStore.ts'
import { useMessages } from '../i18n/index.ts'
import { Rich } from './Rich.tsx'
import { TierIcon } from './TierIcon.tsx'

interface Props {
  runs: DailyRuns
  endless: Endless
  streak: number
  onBack: () => void
}

/** Everything flown so far, from what this browser remembers. */
export function Logbook({ runs, endless: { log }, streak, onBack }: Props) {
  const t = useMessages()
  const s = dailyStats(runs)
  const most = Math.max(1, ...Object.values(s.outcomes))
  const figures = [
    [t.log.flights, s.flights],
    [t.log.streak, t.log.days(streak)],
    [t.log.longestStreak, t.log.days(s.longestStreak)],
    [t.log.best, t.metres(s.bestAltitude)],
    [t.log.average, t.metres(s.averageAltitude)],
    [t.log.space, t.log.times(s.spaceFlights)],
  ]
  return (
    <main className="page results logbook">
      <div className="panel">
        <h1>{t.logbook}</h1>
        <section>
          <h2>{t.daily}</h2>
          {s.flights === 0 ? (
            <p>{t.log.empty}</p>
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
              <h3>{t.log.answers}</h3>
              <ul className="spread">
                {OUTCOMES.map((o) => {
                  const tier = o === 'turbulence' ? null : getTier(o)
                  return (
                    <li key={o}>
                      <TierIcon tier={o} />
                      <span>{t.tiers[o].name}</span>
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
          <h2>{t.endless}</h2>
          {(['survival', 'free'] as const).map((mode) => {
            const best = log.best[mode]
            return <p key={mode}><Rich>{t.log.endless(t[mode], best.altitude, best.answers)}</Rich></p>
          })}
        </section>
        <p className="note">{t.log.note}</p>
        <button className="primary" autoFocus onClick={onBack}>{t.back}</button>
      </div>
    </main>
  )
}
