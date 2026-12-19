import type { DailyRun } from '../game/dailyRun.ts'
import { altitude } from '../game/scoring.ts'
import { skyInk } from '../sky/palette.ts'
import { longDate, metres } from './format.ts'

interface Props {
  today: string
  run: DailyRun | undefined
  streak: number
  onFly: () => void
  onHelp: () => void
}

export function Home({ today, run, streak, onFly, onHelp }: Props) {
  const underWay = run && run.rounds.length > 0
  return (
    <main className="page home">
      <header className={`title ${skyInk(run ? altitude(run.rounds) : 0)}`}>
        <h1>Rarefied</h1>
        <p className="lead">The rarer your answer, the higher you fly.</p>
      </header>
      <section className="panel ticket">
        <h2>Daily Ascent</h2>
        <p>{longDate(today)}</p>
        <p>
          {underWay
            ? `You're at ${metres(altitude(run.rounds))} with ${run.promptIds.length - run.rounds.length} to go.`
            : '7 prompts, 25 seconds each, one attempt.'}
        </p>
        <button className="primary" autoFocus onClick={onFly}>
          {underWay ? `Continue with prompt ${run.rounds.length + 1}` : 'Take off'}
        </button>
        {streak > 0 && (
          <p>
            Streak: <strong>{streak} {streak === 1 ? 'day' : 'days'}</strong>
          </p>
        )}
        <button className="plain" onClick={onHelp}>
          How to play
        </button>
      </section>
    </main>
  )
}
