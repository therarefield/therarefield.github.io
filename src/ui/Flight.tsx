import { useEffect, useRef, useState, type FormEvent } from 'react'
import { play } from '../audio/sound.ts'
import { promptData, promptText } from '../data/index.ts'
import { balloonsLeft, MAX_BALLOONS } from '../game/endless.ts'
import type { ActiveRound } from '../game/round.ts'
import { getTier, tierClimb, tierFill } from '../game/tiers.ts'
import { advance, confirm, guess, land, type Journey, type Ticket } from '../state/journey.ts'
import { Balloons } from './Balloons.tsx'
import { useLanguage, useMessages } from '../i18n/index.ts'
import { useVisibleArea } from './hooks.ts'
import { Altimeter, FuelGauge, FullTank } from './instruments.tsx'
import { TierIcon } from './TierIcon.tsx'
import type { Reveal as RevealState } from './useReveal.ts'

interface Props {
  run: Journey
  /** The part of the flight to show now, which holds back the last result during the suspense. */
  shown: Journey['rounds']
  height: number
  reveal: RevealState
  onFinish: () => void
}

export function Flight({ run, shown, height, reveal, onFinish }: Props) {
  useVisibleArea()
  const t = useMessages()
  const { mode } = run.ticket
  const number = run.rounds.length + (run.current ? 1 : 0)
  return (
    <main className="flight">
      <Altimeter
        height={height}
        climbMs={reveal.climbMs}
        endless={mode !== 'daily'}
        label={t.flight.prompt(number, run.length)}
      >
        {mode === 'survival' && <Balloons left={balloonsLeft(shown)} />}
      </Altimeter>
      {run.current ? (
        <Asking key={number} ticket={run.ticket} round={run.current} />
      ) : (
        <Reveal key={number} run={run} reveal={reveal} onFinish={onFinish} />
      )}
      {mode !== 'daily' && !run.over && (run.current || reveal.stage === 'landed') && (
        <Land
          key={`land${number}`}
          onLand={() => {
            land(mode)
            onFinish()
          }}
        />
      )}
    </main>
  )
}

/** Asks for a second press, since landing cannot be undone. */
function Land({ onLand }: { onLand: () => void }) {
  const t = useMessages()
  const [sure, setSure] = useState(false)
  useEffect(() => {
    if (!sure) return
    const id = setTimeout(() => setSure(false), 4000)
    return () => clearTimeout(id)
  }, [sure])
  return (
    <button className="land" onClick={() => (sure ? onLand() : setSure(true))} onBlur={() => setSure(false)}>
      <span role="status">{sure ? t.flight.landSure : t.flight.land}</span>
    </button>
  )
}

function Asking({ ticket, round }: { ticket: Ticket; round: ActiveRound }) {
  const prompt = promptData().promptById.get(round.promptId)!
  const t = useMessages()
  const language = useLanguage()
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const { confirming, rejected, repeated } = round

  // Back from "Did you mean...?" or after a miss: ready to type over the guess.
  useEffect(() => {
    if (!confirming) input.current?.select()
  }, [confirming, rejected, repeated])
  useEffect(() => {
    if (rejected !== null || repeated) play((s) => s.nudge())
  }, [rejected, repeated])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    guess(ticket, text)
  }

  return (
    <section className="panel asking">
      <div className="question">
        {round.durationMs === null ? <FullTank /> : <FuelGauge ticket={ticket} round={round} durationMs={round.durationMs} />}
        <h2 className="prompt" id="prompt">
          {promptText(prompt, language)}
        </h2>
      </div>
      {confirming ? (
        <div className="confirm" role="group" aria-labelledby="did-you-mean">
          <p id="did-you-mean" role="alert">
            {confirming.options.length > 1 ? t.flight.whichOne : t.flight.didYouMean}
          </p>
          {confirming.options.map((name, i) => (
            <button key={name} className="primary" autoFocus={i === 0} onClick={() => confirm(ticket, name)}>
              {name}
            </button>
          ))}
          <button className="plain" onClick={() => confirm(ticket, null)}>
            {confirming.options.length > 1 ? t.flight.noneOfThese : t.flight.no}
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.flight.hint}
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
            {t.flight.answer}
          </button>
          <p id="notice" className="notice" role="alert">
            {repeated ? t.flight.repeated(repeated)
            : rejected !== null && t.flight.rejected(rejected)}
          </p>
        </form>
      )}
    </section>
  )
}

function Reveal({ run, reveal, onFinish }: { run: Journey; reveal: RevealState; onFinish: () => void }) {
  const { stage, skip } = reveal
  const t = useMessages()
  const language = useLanguage()
  const result = run.rounds.at(-1)!
  const prompt = promptData().promptById.get(result.promptId)!
  const last = run.over
  const landed = stage === 'landed'
  const tier = result.kind === 'answered' ? getTier(result.tier) : null
  const { name, meaning } = t.tiers[tier?.id ?? 'turbulence']
  const said =
    result.kind === 'answered' ? result.answer
    : result.reason === 'timeout' ? t.flight.outOfFuel
    : landed ? t.flight.unknown(result.guess ?? '') : (result.guess ?? '')

  let lives = ''
  if (run.ticket.mode === 'survival') {
    const now = balloonsLeft(run.rounds)
    const before = balloonsLeft(run.rounds.slice(0, -1))
    if (now <= 0) lives = t.flight.lastBalloon
    else if (now < before) lives = t.flight.burst(now)
    else if (now > before) lives = t.flight.mended(now, now === MAX_BALLOONS)
  }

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
    else advance(run.ticket)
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
        <p>{promptText(prompt, language)}</p>
        <p className="said">{said}</p>
        <div className="verdict">
          <TierIcon tier={tier?.id ?? 'turbulence'} />
          <h2>{name}</h2>
          <p>{meaning}</p>
          <p className="gain">{tier ? `+${t.metres(tierClimb(tier.id))}` : '\u00a0'}</p>
          {lives && <p className="lives">{lives}</p>}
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
        {landed && `${said}. ${name}. ${tier ? t.flight.up(t.metres(tierClimb(tier.id))) : meaning}. ${lives}`}
      </p>
      <button className={landed ? 'primary' : 'primary quiet'} autoFocus onClick={press}>
        {!landed ? t.flight.skip : last ? t.flight.seeFlight : t.flight.next}
      </button>
    </section>
  )
}
