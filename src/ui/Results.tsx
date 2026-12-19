import { msToNextDaily } from '../game/daily.ts'
import type { DailyRun } from '../game/dailyRun.ts'
import { altitude, EDGE_OF_SPACE_M, reachedSpace, totalPoints } from '../game/scoring.ts'
import { useMessages, whereabouts } from '../i18n/index.ts'
import { countdown } from './format.ts'
import { Rich } from './Rich.tsx'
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
  const t = useMessages()
  const now = useNow(1000)
  const height = altitude(run.rounds)
  const isNewDay = run.date !== today
  return (
    <main className="page results">
      <div className="panel">
      <p>{t.daily}, {t.date(run.date)}</p>
      <h1>{t.metres(height)}</h1>
      <p className="lead">
        {whereabouts(t, height)}.{' '}
        {reachedSpace(run.rounds)
          ? t.results.crossed
          : t.results.short(EDGE_OF_SPACE_M - height)}
      </p>
      <p>
        <Rich>{t.results.points(totalPoints(run.rounds), run.promptIds.length * 100)}</Rich>
        {streak > 0 && (
          <>
            {' '}· <Rich>{t.streak(streak)}</Rich>
          </>
        )}
      </p>
      <FlightPath rounds={run.rounds} />
      <ShareBar
        title={t.date(run.date)} height={t.metres(height)} where={whereabouts(t, height)} rounds={run.rounds} streak={streak}
        fileName={`rarefied-${run.date}`}
      />
      <FlightLog rounds={run.rounds} reveal />
      {isNewDay ? (
        <button className="primary" onClick={onHome}>
          {t.results.newDay}
        </button>
      ) : (
        <p className="clock">
          <Rich>{t.results.nextFlight(countdown(msToNextDaily(new Date(now))))}</Rich>
        </p>
      )}
      {!isNewDay && (
        <button className="secondary" onClick={onEndless}>
          {t.results.keepFlying}
        </button>
      )}
      <div className="links">
        {!isNewDay && (
          <button className="plain" onClick={onHome}>
            {t.home}
          </button>
        )}
        <button className="plain" onClick={onLogbook}>
          {t.logbook}
        </button>
        <button className="plain" onClick={onHelp}>
          {t.howToPlay}
        </button>
      </div>
      </div>
    </main>
  )
}
