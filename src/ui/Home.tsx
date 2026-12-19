import { msToNextDaily } from '../game/daily.ts'
import { isComplete, type DailyRun } from '../game/dailyRun.ts'
import { altitude } from '../game/scoring.ts'
import { skyInk } from '../sky/palette.ts'
import { countdown, longDate, metres, plural } from './format.ts'

interface Props {
  today: string
  run: DailyRun | undefined
  streak: number
  onFly: () => void
  onResults: () => void
  onEndless: () => void
  onHelp: () => void
  onLogbook: () => void
}

export function Home({ today, run, streak, onFly, onResults, onEndless, onHelp, onLogbook }: Props) {
  const height = altitude(run?.rounds ?? [])
  const done = run !== undefined && isComplete(run)
  const underWay = !done && run !== undefined && run.rounds.length > 0
  return (
    <main className="page home">
      <header className={`title ${skyInk(height)}`}>
        <h1>Rarefied</h1>
        <p className="lead">The rarer your answer, the higher you fly.</p>
      </header>
      <section className="panel ticket">
        <h2>Daily Ascent</h2>
        <p>
          {longDate(today)}
          {streak > 0 && <> · Streak: <strong>{plural(streak, 'day')}</strong></>}
        </p>
        <p>
          {done ? <>You reached <strong>{metres(height)}</strong>. Next in{' '}
              <span className="clock">{countdown(msToNextDaily(new Date()))}</span>.</>
          : underWay ? `You're at ${metres(height)} with ${run.promptIds.length - run.rounds.length} to go.`
          : '7 prompts, 25 seconds each, one attempt.'}
        </p>
        {done ? (
          <button className="primary quiet" onClick={onResults}>See today's flight</button>
        ) : (
          <button className="primary" autoFocus onClick={onFly}>
            {underWay ? `Continue with prompt ${run.rounds.length + 1}` : 'Take off'}
          </button>
        )}
        <button className={done ? 'primary' : 'secondary'} onClick={onEndless}>Endless Sky</button>
        <div className="links">
          <button className="plain" onClick={onLogbook}>Logbook</button>
          <button className="plain" onClick={onHelp}>How to play</button>
        </div>
      </section>
    </main>
  )
}
