import { msToNextDaily } from '../game/daily.ts'
import { isComplete, type DailyRun } from '../game/dailyRun.ts'
import { altitude } from '../game/scoring.ts'
import { skyInk } from '../sky/palette.ts'
import { capital, useMessages } from '../i18n/index.ts'
import { countdown } from './format.ts'
import { Rich } from './Rich.tsx'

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
  const t = useMessages()
  const height = altitude(run?.rounds ?? [])
  const done = run !== undefined && isComplete(run)
  const underWay = !done && run !== undefined && run.rounds.length > 0
  return (
    <main className="page home">
      <header className={`title ${skyInk(height)}`}>
        <h1>Rarefied</h1>
        <p className="lead">{t.tagline}</p>
      </header>
      <section className="panel ticket">
        <h2>{t.daily}</h2>
        <p>
          {capital(t.date(today))}
          {streak > 0 && <> · <Rich>{t.streak(streak)}</Rich></>}
        </p>
        <p className="clock">
          <Rich>
            {done ? t.homeCard.done(height, countdown(msToNextDaily(new Date())))
            : underWay ? t.homeCard.underWay(height, run.promptIds.length - run.rounds.length)
            : t.homeCard.intro}
          </Rich>
        </p>
        {done ? (
          <button className="primary quiet" onClick={onResults}>{t.homeCard.seeFlight}</button>
        ) : (
          <button className="primary" autoFocus onClick={onFly}>
            {underWay ? t.homeCard.resume(run.rounds.length + 1) : t.homeCard.takeOff}
          </button>
        )}
        <button className={done ? 'primary' : 'secondary'} onClick={onEndless}>{t.endless}</button>
        <div className="links">
          <button className="plain" onClick={onLogbook}>{t.logbook}</button>
          <button className="plain" onClick={onHelp}>{t.howToPlay}</button>
        </div>
      </section>
    </main>
  )
}
