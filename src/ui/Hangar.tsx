import { useState } from 'react'
import { survivalRoundMs, type EndlessMode } from '../game/endless.ts'
import { altitude } from '../game/scoring.ts'
import type { Endless } from '../state/endlessStore.ts'
import { FlightLog } from './FlightLog.tsx'
import { useMessages } from '../i18n/index.ts'
import { Rich } from './Rich.tsx'

interface Props {
  endless: Endless
  onStart: (mode: EndlessMode, timed: boolean) => void
  onContinue: (mode: EndlessMode) => void
  onHome: () => void
}

/** Where an Endless Sky flight is chosen, and its records are kept. */
export function Hangar({ endless: { runs, log }, onStart, onContinue, onHome }: Props) {
  const t = useMessages()
  const [timed, setTimed] = useState(runs.free?.timed ?? false)

  const record = (mode: EndlessMode) => {
    const { altitude: best, answers } = log.best[mode]
    return best > 0 && (
      <p className="best">
        <Rich>{t.results.record(best, answers)}</Rich>
      </p>
    )
  }
  const flying = (mode: EndlessMode) => {
    const run = runs[mode]
    return run && !run.over ? run : undefined
  }
  const { survival, free } = { survival: flying('survival'), free: flying('free') }

  return (
    <main className="page results hangar">
      <div className="panel">
        <h1>{t.endless}</h1>
        <p>{t.hangar.intro}</p>
        <section>
          <h2>{t.survival}</h2>
          <p>
            {t.hangar.survival(survivalRoundMs(0) / 1000, survivalRoundMs(1e6) / 1000)}
          </p>
          {record('survival')}
          {survival ? (
            <button className="primary" autoFocus onClick={() => onContinue('survival')}>
              {t.hangar.resume(altitude(survival.rounds))}
            </button>
          ) : (
            <button className="primary" autoFocus onClick={() => onStart('survival', true)}>
              {t.hangar.flySurvival}
            </button>
          )}
        </section>
        <section>
          <h2>{t.free}</h2>
          <p>{t.hangar.free}</p>
          {record('free')}
          {free ? (
            <button className="primary" onClick={() => onContinue('free')}>
              {t.hangar.resume(altitude(free.rounds))}
            </button>
          ) : (
            <>
              <label className="switch">
                <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
                {t.hangar.timed}
              </label>
              <button className="primary" onClick={() => onStart('free', timed)}>
                {t.hangar.flyFree}
              </button>
            </>
          )}
        </section>
        {log.finds.length > 0 && (
          <section>
            <h2>{t.hangar.finds}</h2>
            <FlightLog rounds={log.finds.slice(0, 5).map((f) => ({ kind: 'answered', guess: f.answer, ...f }))} />
          </section>
        )}
        <button className="plain" onClick={onHome}>
          {t.home}
        </button>
      </div>
    </main>
  )
}
