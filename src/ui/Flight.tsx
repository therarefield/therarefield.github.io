import { useEffect, useRef, useState, type FormEvent } from 'react'
import { play } from '../audio/sound.ts'
import { promptById } from '../data/index.ts'
import { isComplete, type DailyRun } from '../game/dailyRun.ts'
import type { ActiveRound } from '../game/round.ts'
import { getTier, tierClimb, tierFill } from '../game/tiers.ts'
import { advance, confirm, guess } from '../state/dailyActions.ts'
import { metres } from './format.ts'
import { useVisibleArea } from './hooks.ts'
import { Altimeter, FuelGauge } from './instruments.tsx'
import { TierIcon } from './TierIcon.tsx'
import type { Reveal as RevealState } from './useReveal.ts'

interface Props {
  run: DailyRun
  /** Altitude to show now, which holds back during the suspense. */
  height: number
  reveal: RevealState
  onFinish: () => void
}

export function Flight({ run, height, reveal, onFinish }: Props) {
  useVisibleArea()
  const number = run.rounds.length + (run.current ? 1 : 0)
  return (
    <main className="flight">
      <Altimeter height={height} climbMs={reveal.climbMs} label={`Prompt ${number} of ${run.promptIds.length}`} />
      {run.current ? (
        <Asking key={run.current.promptId} date={run.date} round={run.current} />
      ) : (
        <Reveal key={number} run={run} reveal={reveal} onFinish={onFinish} />
      )}
    </main>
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
  useEffect(() => {
    if (rejected !== null) play((s) => s.nudge())
  }, [rejected])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    guess(date, text)
  }

  return (
    <section className="panel asking">
      <div className="question">
        <FuelGauge date={date} round={round} />
        <h2 className="prompt" id="prompt">
          {prompt.text}
        </h2>
      </div>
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

function Reveal({ run, reveal, onFinish }: { run: DailyRun; reveal: RevealState; onFinish: () => void }) {
  const { stage, skip } = reveal
  const result = run.rounds.at(-1)!
  const prompt = promptById.get(result.promptId)!
  const last = isComplete(run)
  const landed = stage === 'landed'
  const tier = result.kind === 'answered' ? getTier(result.tier) : null
  const name = tier?.name ?? 'Turbulence'
  const said =
    result.kind === 'answered' ? result.answer
    : result.reason === 'timeout' ? 'Out of fuel'
    : landed ? `"${result.guess}" isn't on our charts` : (result.guess ?? '')

  // A press meant for one step must not also trigger the next: sending the
  // answer must not skip the reveal, and skipping must not leave it.
  const ready = useRef(0)
  useEffect(() => {
    ready.current = performance.now() + 350
  }, [landed])

  const press = () => {
    if (performance.now() < ready.current) return
    if (!landed) skip()
    else if (last) onFinish()
    else advance(run.date)
  }
  useEffect(() => {
    if (landed) return
    const tap = () => {
      if (performance.now() >= ready.current) skip()
    }
    window.addEventListener('pointerdown', tap)
    return () => window.removeEventListener('pointerdown', tap)
  }, [landed, skip])

  return (
    <section className="reveal">
      <div
        className={`stamp${landed ? ` landed ${tier?.id ?? 'turbulence'}` : ''}`}
        style={landed && tier ? { background: tierFill(tier) } : undefined}
      >
        <p>{prompt.text}</p>
        <p className="said">{said}</p>
        <div className="verdict">
          <TierIcon tier={tier?.id ?? 'turbulence'} />
          <h2>{name}</h2>
          <p>{tier?.meaning ?? 'No climb this time'}</p>
          <p className="gain">{tier ? `+${metres(tierClimb(tier.id))}` : '\u00a0'}</p>
        </div>
        {!landed && (
          <div className="waiting" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
      <p className="sr-only" role="status">
        {landed && `${said}. ${name}. ${tier ? `Up ${metres(tierClimb(tier.id))}` : 'No climb this time'}.`}
      </p>
      <button className={landed ? 'primary' : 'primary quiet'} autoFocus onClick={press}>
        {!landed ? 'Skip' : last ? 'See your flight' : 'Next prompt'}
      </button>
    </section>
  )
}
