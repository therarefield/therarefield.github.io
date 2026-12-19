import type { CSSProperties } from 'react'
import { promptData, promptText } from '../data/index.ts'
import { rarestAnswers } from '../game/suggest.ts'
import { getTier, tierFill } from '../game/tiers.ts'
import type { RoundResult } from '../game/types.ts'
import { useLanguage, useMessages } from '../i18n/index.ts'
import { TierIcon } from './TierIcon.tsx'

interface Props {
  rounds: readonly RoundResult[]
  /** Adds the rarest answers to each prompt. Only for flights that are over. */
  reveal?: boolean
}

export function FlightLog({ rounds, reveal }: Props) {
  const t = useMessages()
  const language = useLanguage()
  return (
    <ol className="log">
      {rounds.map((r, i) => {
        const tier = r.kind === 'answered' ? getTier(r.tier) : null
        const prompt = promptData().promptById.get(r.promptId)
        return (
          <li key={i} style={{ '--i': Math.min(i, 10) } as CSSProperties}>
            <span className="badge" style={{ background: tier ? tierFill(tier) : undefined }}>
              <TierIcon tier={tier?.id ?? 'turbulence'} />
            </span>
            <span>
              <small>{prompt && promptText(prompt, language)}</small>
              <br />
              {r.kind === 'answered' ? <strong lang="en">{r.answer}</strong> : r.guess ? <s>{r.guess}</s> : t.results.noAnswer}
            </span>
            <span className="climb">{t.tiers[tier?.id ?? 'turbulence'].name}</span>
            {reveal && prompt && (
              <p className="rarest">
                <span>{tier?.id === 'outOfThisWorld' ? t.results.alsoRare : t.results.rarest}</span>{' '}
                <bdi lang="en">{rarestAnswers(prompt, r.kind === 'answered' ? r.answer : undefined).join(' · ')}</bdi>
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
