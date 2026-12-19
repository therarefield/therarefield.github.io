import { useEffect, useRef } from 'react'
import { TIERS, tierClimb, tierFill } from '../game/tiers.ts'
import { metres } from './format.ts'
import { TierIcon } from './TierIcon.tsx'

export function HowToPlay({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const el = dialog.current
    el?.showModal()
    title.current?.focus()
    return () => el?.close()
  }, [])

  return (
    <dialog ref={dialog} className="how-to" onClose={onClose} aria-labelledby="how-title">
      {/* Takes focus on opening; otherwise the button would, scrolling past the text. */}
      <h2 id="how-title" tabIndex={-1} ref={title}>How to play</h2>
      <p>
        You get 7 prompts and 25 seconds for each. Type any answer that fits. The less obvious it is, the higher
        your balloon climbs.
      </p>
      <ul className="tiers">
        {TIERS.map((t) => (
          <li key={t.id}>
            <span className="badge" style={{ background: tierFill(t) }}>
              <TierIcon tier={t.id} />
            </span>
            <span>
              <strong>{t.name}</strong>
              <br />
              {t.meaning}
            </span>
            <span className="climb">+{metres(tierClimb(t.id))}</span>
          </li>
        ))}
      </ul>
      <p>
        A wrong answer gets one more try. Miss again or run out of fuel and you hit <strong>Turbulence</strong>: no
        climb. Space begins at 100,000 m, so reaching it takes a near-perfect flight.
      </p>
      <p>Small typos are fine. Everyone gets the same prompts each day, and new ones arrive at midnight UTC.</p>
      <p className="note">
        Rarity is our own estimate of how often people would say each answer. It isn't measured from other players.
      </p>
      <button className="primary" onClick={() => dialog.current?.close()}>
        Got it
      </button>
    </dialog>
  )
}
