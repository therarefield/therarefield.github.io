import type { CSSProperties } from 'react'
import { promptById } from '../data/index.ts'
import { msToNextDaily } from '../game/daily.ts'
import type { DailyRun } from '../game/dailyRun.ts'
import { altitude, EDGE_OF_SPACE_M, reachedSpace, totalPoints } from '../game/scoring.ts'
import { getTier, tierFill } from '../game/tiers.ts'
import { countdown, longDate, metres, whereabouts } from './format.ts'
import { useNow } from './hooks.ts'
import { TierIcon } from './TierIcon.tsx'

interface Props {
  run: DailyRun
  today: string
  streak: number
  onHome: () => void
  onHelp: () => void
}

export function Results({ run, today, streak, onHome, onHelp }: Props) {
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
      <ol className="log">
        {run.rounds.map((r, i) => {
          const tier = r.kind === 'answered' ? getTier(r.tier) : null
          return (
            <li key={r.promptId} style={{ '--i': i } as CSSProperties}>
              <span className="badge" style={{ background: tier ? tierFill(tier) : undefined }}>
                <TierIcon tier={tier?.id ?? 'turbulence'} />
              </span>
              <span>
                <small>{promptById.get(r.promptId)?.text}</small>
                <br />
                {r.kind === 'answered' ? <strong>{r.answer}</strong> : r.guess ? <s>{r.guess}</s> : 'No answer'}
              </span>
              <span className="climb">{tier?.name ?? 'Turbulence'}</span>
            </li>
          )
        })}
      </ol>
      {isNewDay ? (
        <button className="primary" onClick={onHome}>
          Today's flight is ready
        </button>
      ) : (
        <p>
          Next flight in <strong className="clock">{countdown(msToNextDaily(new Date(now)))}</strong>
        </p>
      )}
      <button className="plain" onClick={onHelp}>
        How to play
      </button>
      </div>
    </main>
  )
}
