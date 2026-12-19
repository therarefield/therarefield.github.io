import type { CSSProperties } from 'react'
import { promptById } from '../data/index.ts'
import { getTier, tierFill } from '../game/tiers.ts'
import type { RoundResult } from '../game/types.ts'
import { TierIcon } from './TierIcon.tsx'

export function FlightLog({ rounds }: { rounds: readonly RoundResult[] }) {
  return (
    <ol className="log">
      {rounds.map((r, i) => {
        const tier = r.kind === 'answered' ? getTier(r.tier) : null
        return (
          <li key={i} style={{ '--i': Math.min(i, 10) } as CSSProperties}>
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
  )
}
