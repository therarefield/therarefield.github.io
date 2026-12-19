import { answersGiven, rarest, type EndlessRun } from '../game/endless.ts'
import { altitude } from '../game/scoring.ts'
import { FlightLog } from './FlightLog.tsx'
import { FlightPath } from './FlightPath.tsx'
import { ShareBar } from './ShareBar.tsx'
import { metres, plural, whereabouts } from './format.ts'

interface Props {
  run: EndlessRun
  onAgain: () => void
  onHangar: () => void
}

export function EndlessResults({ run, onAgain, onHangar }: Props) {
  const height = altitude(run.rounds)
  const answers = answersGiven(run.rounds)
  const finds = rarest(run.rounds).slice(0, 5)
  const { before } = run
  const name = `Endless Sky, ${run.mode === 'survival' ? 'Survival' : 'Free Flight'}`
  const records = [
    height > before.altitude && (before.altitude ? `New best altitude, up from ${metres(before.altitude)}` : 'Your first altitude to beat'),
    answers > before.answers && before.answers > 0 && `Longest run yet, up from ${plural(before.answers, 'answer')}`,
  ].filter((r) => r !== false)
  return (
    <main className="page results">
      <div className="panel">
        <p>{name}</p>
        <h1>{metres(height)}</h1>
        <p className="lead">
          {whereabouts(height)}, after {plural(answers, 'answer')}.
        </p>
        {records.length > 0 && (
          <ul className="records">
            {records.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
        {!records.length && (
          <p>
            Best altitude <strong>{metres(before.altitude)}</strong>, longest run{' '}
            <strong>{plural(before.answers, 'answer')}</strong>
          </p>
        )}
        {run.rounds.length > 0 && (
          <>
            <FlightPath rounds={run.rounds} />
            <ShareBar
              title={`${name}, ${plural(answers, 'answer')}`} height={metres(height)} where={whereabouts(height)}
              rounds={run.rounds} fileName={`rarefied-${run.mode}`}
            />
          </>
        )}
        {finds.length > 0 && (
          <section>
            <h2>Rarest answers this flight</h2>
            <FlightLog rounds={finds.map((f) => ({ kind: 'answered', guess: f.answer, ...f }))} />
          </section>
        )}
        {run.rounds.length > 0 && (
          <details>
            <summary>All {plural(run.rounds.length, 'prompt')}</summary>
            <FlightLog rounds={run.rounds} reveal />
          </details>
        )}
        <button className="primary" autoFocus onClick={onAgain}>
          Fly again
        </button>
        <button className="plain" onClick={onHangar}>
          Endless Sky
        </button>
      </div>
    </main>
  )
}
