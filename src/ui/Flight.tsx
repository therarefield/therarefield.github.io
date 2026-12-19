import { useEffect, useRef, useState, type FormEvent } from 'react'
import { promptById } from '../data/index.ts'
import { isComplete, type DailyRun } from '../game/dailyRun.ts'
import { timeLeft, type ActiveRound } from '../game/round.ts'
import { altitude, EDGE_OF_SPACE_M } from '../game/scoring.ts'
import { getTier, tierClimb } from '../game/tiers.ts'
import { advance, confirm, expire, guess } from '../state/dailyActions.ts'
import { metres, whereabouts } from './format.ts'
import { useCountUp, useNow, useVisibleArea } from './hooks.ts'
import { TierIcon } from './TierIcon.tsx'

export function Flight({ run, onFinish }: { run: DailyRun; onFinish: () => void }) {
  useVisibleArea()
  const number = run.rounds.length + (run.current ? 1 : 0)
  return (
    <main className="flight">
      <header className="panel">
        <h1 className="count">
          Prompt {number} of {run.promptIds.length}
        </h1>
        <Altitude run={run} />
      </header>
      {run.current ? (
        <Asking key={run.current.promptId} date={run.date} round={run.current} />
      ) : (
        <Reveal key={number} run={run} onFinish={onFinish} />
      )}
    </main>
  )
}

function Altitude({ run }: { run: DailyRun }) {
  const now = altitude(run.rounds)
  const before = run.current ? now : altitude(run.rounds.slice(0, -1))
  const shown = useCountUp(before, now)
  return (
    <div className="altitude">
      <span>
        <strong>{metres(shown)}</strong> {whereabouts(now)}
      </span>
      <div className="track" aria-hidden="true">
        <i style={{ width: `${Math.min(100, (shown / EDGE_OF_SPACE_M) * 100)}%` }} />
      </div>
    </div>
  )
}

function Asking({ date, round }: { date: string; round: ActiveRound }) {
  const prompt = promptById.get(round.promptId)!
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const { confirming, rejected } = round

  // Back from "Did you mean...?" or after a miss: ready to type over the guess.
  useEffect(() => {
    if (!confirming) input.current?.select()
  }, [confirming, rejected])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    guess(date, text)
  }

  return (
    <section className="panel asking">
      <Fuel date={date} round={round} />
      <h2 className="prompt" id="prompt">
        {prompt.text}
      </h2>
      {confirming ? (
        <div className="confirm" role="group" aria-labelledby="did-you-mean">
          <p id="did-you-mean" role="alert">
            {confirming.options.length > 1 ? 'Which one did you mean?' : 'Did you mean this?'}
          </p>
          {confirming.options.map((name, i) => (
            <button key={name} className="primary" autoFocus={i === 0} onClick={() => confirm(date, name)}>
              {name}
            </button>
          ))}
          <button className="plain" onClick={() => confirm(date, null)}>
            {confirming.options.length > 1 ? 'None of these' : 'No'}
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
            type="text"
            maxLength={80}
            enterKeyHint="go"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-labelledby="prompt"
            aria-describedby="notice"
          />
          <button className="primary" disabled={!text.trim()}>
            Answer
          </button>
          <p id="notice" className="notice" role="alert">
            {rejected !== null && `"${rejected}" isn't on our charts. One more try.`}
          </p>
        </form>
      )}
    </section>
  )
}

function Fuel({ date, round }: { date: string; round: ActiveRound }) {
  const left = timeLeft(round, useNow(100))
  const seconds = Math.ceil(left / 1000)
  const empty = left <= 0
  useEffect(() => {
    if (empty) expire(date)
  }, [empty, date])
  return (
    <div className={`fuel${seconds <= 5 ? ' low' : ''}`}>
      <span aria-hidden="true">
        Fuel <strong>{seconds}s</strong>
      </span>
      <div className="track" aria-hidden="true">
        <i style={{ width: `${(left / round.durationMs) * 100}%` }} />
      </div>
      <span className="sr-only" role="status">
        {seconds <= 5 ? '5 seconds left' : seconds <= 10 ? '10 seconds left' : ''}
      </span>
    </div>
  )
}

function Reveal({ run, onFinish }: { run: DailyRun; onFinish: () => void }) {
  const result = run.rounds.at(-1)!
  const prompt = promptById.get(result.promptId)!
  const last = isComplete(run)
  const tier = result.kind === 'answered' ? getTier(result.tier) : null
  const shownAt = useRef(0)
  useEffect(() => {
    shownAt.current = performance.now()
  }, [])

  const next = () => {
    // The key press that sent the answer must not also skip the reveal.
    if (performance.now() - shownAt.current < 400) return
    if (last) onFinish()
    else advance(run.date)
  }

  return (
    <section className="reveal">
      <div className="stamp" role="status" style={{ background: tier?.colour }}>
        <p>{prompt.text}</p>
        <TierIcon tier={tier?.id ?? 'turbulence'} />
        {result.kind === 'answered' ? (
          <p className="said">{result.answer}</p>
        ) : (
          <p className="said">
            {result.reason === 'timeout' ? 'Out of fuel' : `"${result.guess}" isn't on our charts`}
          </p>
        )}
        <h2>{tier?.name ?? 'Turbulence'}</h2>
        <p>{tier?.meaning ?? 'No climb this time'}</p>
        {tier && <p className="gain">+{metres(tierClimb(tier.id))}</p>}
      </div>
      <button className="primary" autoFocus onClick={next}>
        {last ? 'See your flight' : 'Next prompt'}
      </button>
    </section>
  )
}
