import { useState } from 'react'
import { survivalRoundMs, type EndlessMode } from '../game/endless.ts'
import { altitude } from '../game/scoring.ts'
import type { Endless } from '../state/endlessStore.ts'
import { FlightLog } from './FlightLog.tsx'
import { metres, plural } from './format.ts'

interface Props {
  endless: Endless
  onStart: (mode: EndlessMode, timed: boolean) => void
  onContinue: (mode: EndlessMode) => void
  onHome: () => void
}

/** Where an Endless Sky flight is chosen, and its records are kept. */
export function Hangar({ endless: { runs, log }, onStart, onContinue, onHome }: Props) {
  const [timed, setTimed] = useState(runs.free?.timed ?? false)

  const record = (mode: EndlessMode) => {
    const { altitude: best, answers } = log.best[mode]
    return best > 0 && (
      <p className="best">
        Best altitude <strong>{metres(best)}</strong>, longest run <strong>{plural(answers, 'answer')}</strong>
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
        <h1>Endless Sky</h1>
        <p>Past the Moon, past the planets, and on for as long as you can think of answers.</p>
        <section>
          <h2>Survival</h2>
          <p>
            3 balloons. Turbulence bursts one; Aurora or better mends one. Fuel starts at {survivalRoundMs(0) / 1000} seconds
            and shrinks to {survivalRoundMs(1e6) / 1000}.
          </p>
          {record('survival')}
          {survival ? (
            <button className="primary" autoFocus onClick={() => onContinue('survival')}>
              Continue at {metres(altitude(survival.rounds))}
            </button>
          ) : (
            <button className="primary" autoFocus onClick={() => onStart('survival', true)}>
              Fly Survival
            </button>
          )}
        </section>
        <section>
          <h2>Free Flight</h2>
          <p>Nothing to lose. Land whenever you like.</p>
          {record('free')}
          {free ? (
            <button className="primary" onClick={() => onContinue('free')}>
              Continue at {metres(altitude(free.rounds))}
            </button>
          ) : (
            <>
              <label className="switch">
                <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
                Burn fuel: 25 seconds a prompt
              </label>
              <button className="primary" onClick={() => onStart('free', timed)}>
                Fly free
              </button>
            </>
          )}
        </section>
        {log.finds.length > 0 && (
          <section>
            <h2>Rarest finds</h2>
            <FlightLog rounds={log.finds.slice(0, 5).map((f) => ({ kind: 'answered', guess: f.answer, ...f }))} />
          </section>
        )}
        <button className="plain" onClick={onHome}>
          Home
        </button>
      </div>
    </main>
  )
}
