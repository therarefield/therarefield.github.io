import { msToNextDaily } from '../game/daily.ts'
import type { DailyRun } from '../game/dailyRun.ts'
import { altitude, EDGE_OF_SPACE_M, reachedSpace, totalPoints } from '../game/scoring.ts'
import { countdown, longDate, metres, whereabouts } from './format.ts'
import { useNow } from './hooks.ts'
import { FlightLog } from './FlightLog.tsx'
import { FlightPath } from './FlightPath.tsx'
import { ShareBar } from './ShareBar.tsx'

interface Props {
  run: DailyRun
  today: string
  streak: number
  onHome: () => void
  onEndless: () => void
  onHelp: () => void
  onLogbook: () => void
}

export function Results({ run, today, streak, onHome, onEndless, onHelp, onLogbook }: Props) {
  const now = useNow(1000)
  const height = altitude(run.rounds)
  const isNewDay = run.date !== today
  return (
    <main className="page results">
      <div className="panel">
      <p>Daily Ascent, {longDate(run.date)}</p>
      <h1>{metres(height)}</h1>
      <p className="lead">
        {whereabouts(height)}.{' '}
        {reachedSpace(run.rounds)
          ? 'You crossed the edge of space!'
          : `${metres(EDGE_OF_SPACE_M - height)} short of space.`}
      </p>
      <p>
        <strong>{totalPoints(run.rounds)}</strong> of {run.promptIds.length * 100} points
        {streak > 0 && (
          <>
            {' '}· Streak: <strong>{streak} {streak === 1 ? 'day' : 'days'}</strong>
          </>
        )}
      </p>
      <FlightPath rounds={run.rounds} />
      <ShareBar
        title={longDate(run.date)} height={metres(height)} where={whereabouts(height)} rounds={run.rounds} streak={streak}
        fileName={`rarefied-${run.date}`}
      />
      <FlightLog rounds={run.rounds} reveal />
      {isNewDay ? (
        <button className="primary" onClick={onHome}>
          Today's flight is ready
        </button>
      ) : (
        <p>
          Next flight in <strong className="clock">{countdown(msToNextDaily(new Date(now)))}</strong>
        </p>
      )}
      {!isNewDay && (
        <button className="secondary" onClick={onEndless}>
          Keep flying in Endless Sky
        </button>
      )}
      <div className="links">
        {!isNewDay && (
          <button className="plain" onClick={onHome}>
            Home
          </button>
        )}
        <button className="plain" onClick={onLogbook}>
          Logbook
        </button>
        <button className="plain" onClick={onHelp}>
          How to play
        </button>
      </div>
      </div>
    </main>
  )
}
