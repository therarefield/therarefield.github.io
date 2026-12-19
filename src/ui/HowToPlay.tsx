import { useEffect, useRef } from 'react'
import { TIERS, tierClimb, tierFill } from '../game/tiers.ts'
import { useMessages } from '../i18n/index.ts'
import { Rich } from './Rich.tsx'
import { TierIcon } from './TierIcon.tsx'

export function HowToPlay({ onClose }: { onClose: () => void }) {
  const t = useMessages()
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
      <h2 id="how-title" tabIndex={-1} ref={title}>{t.howToPlay}</h2>
      <p>
        {t.help.intro}
      </p>
      <ul className="tiers">
        {TIERS.map((tier) => (
          <li key={tier.id}>
            <span className="badge" style={{ background: tierFill(tier) }}>
              <TierIcon tier={tier.id} />
            </span>
            <span>
              <strong>{t.tiers[tier.id].name}</strong>
              <br />
              {t.tiers[tier.id].meaning}
            </span>
            <span className="climb">+{t.metres(tierClimb(tier.id))}</span>
          </li>
        ))}
      </ul>
      {t.help.rules.map((rule) => <p key={rule}><Rich>{rule}</Rich></p>)}
      <p className="note">{t.help.note}</p>
      <button className="primary" onClick={() => dialog.current?.close()}>
        {t.help.close}
      </button>
    </dialog>
  )
}
