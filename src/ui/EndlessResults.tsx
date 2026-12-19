import { answersGiven, rarest, type EndlessRun } from '../game/endless.ts'
import { altitude } from '../game/scoring.ts'
import { FlightLog } from './FlightLog.tsx'
import { FlightPath } from './FlightPath.tsx'
import { ShareBar } from './ShareBar.tsx'
import { useMessages, whereabouts } from '../i18n/index.ts'
import { Rich } from './Rich.tsx'

interface Props {
  run: EndlessRun
  onAgain: () => void
  onHangar: () => void
}

export function EndlessResults({ run, onAgain, onHangar }: Props) {
  const t = useMessages()
  const height = altitude(run.rounds)
  const answers = answersGiven(run.rounds)
  const finds = rarest(run.rounds).slice(0, 5)
  const { before } = run
  const records = [
    height > before.altitude && (before.altitude ? t.results.bestAltitude(before.altitude) : t.results.firstAltitude),
    answers > before.answers && before.answers > 0 && t.results.longestRun(before.answers),
  ].filter((r) => r !== false)
  return (
    <main className="page results">
      <div className="panel">
        <p>{t.endless}, {t[run.mode]}</p>
        <h1>{t.metres(height)}</h1>
        <p className="lead">
          {t.results.after(whereabouts(t, height), answers)}
        </p>
        {records.length > 0 && (
          <ul className="records">
            {records.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
        {!records.length && (
          <p>
            <Rich>{t.results.record(before.altitude, before.answers)}</Rich>
          </p>
        )}
        {run.rounds.length > 0 && (
          <>
            <FlightPath rounds={run.rounds} />
            <ShareBar
              title={t.share.endless(t[run.mode], answers)} height={t.metres(height)} where={whereabouts(t, height)}
              rounds={run.rounds} fileName={`rarefied-${run.mode}`}
            />
          </>
        )}
        {finds.length > 0 && (
          <section>
            <h2>{t.results.rarestThisFlight}</h2>
            <FlightLog rounds={finds.map((f) => ({ kind: 'answered', guess: f.answer, ...f }))} />
          </section>
        )}
        {run.rounds.length > 0 && (
          <details>
            <summary>{t.results.allPrompts(run.rounds.length)}</summary>
            <FlightLog rounds={run.rounds} reveal />
          </details>
        )}
        <button className="primary" autoFocus onClick={onAgain}>
          {t.results.again}
        </button>
        <button className="plain" onClick={onHangar}>
          {t.endless}
        </button>
      </div>
    </main>
  )
}
