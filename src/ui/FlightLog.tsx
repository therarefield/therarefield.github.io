import type { CSSProperties } from 'react'
import { promptData } from '../data/index.ts'
import { rarestAnswers } from '../game/suggest.ts'
import { getTier, tierFill } from '../game/tiers.ts'
import type { RoundResult } from '../game/types.ts'
import { TierIcon } from './TierIcon.tsx'

interface Props {
  rounds: readonly RoundResult[]
  /** Adds the rarest answers to each prompt. Only for flights that are over. */
  reveal?: boolean
}

export function FlightLog({ rounds, reveal }: Props) {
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
              <small>{prompt?.text}</small>
              <br />
              {r.kind === 'answered' ? <strong>{r.answer}</strong> : r.guess ? <s>{r.guess}</s> : 'No answer'}
            </span>
            <span className="climb">{tier?.name ?? 'Turbulence'}</span>
            {reveal && prompt && (
              <p className="rarest">
                <span>{tier?.id === 'outOfThisWorld' ? 'Also rare:' : 'Rarest answers:'}</span>{' '}
                {rarestAnswers(prompt, r.kind === 'answered' ? r.answer : undefined).join(' · ')}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
