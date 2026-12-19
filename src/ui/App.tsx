import { prompts } from '../data/index.ts'
import { TIERS, tierClimb } from '../game/tiers.ts'

/** Placeholder until the playable core arrives in Phase 2. */
export function App() {
  return (
    <main>
      <h1>Rarefied</h1>
      <p>The rarer your answer, the higher you fly.</p>
      <ol>
        {TIERS.map((t) => (
          <li key={t.id} style={{ borderColor: t.colour }}>
            <strong>{t.name}</strong>
            <span>{t.meaning}</span>
            <span>+{tierClimb(t.id).toLocaleString('en')} m</span>
          </li>
        ))}
      </ol>
      <p>{prompts.length} prompts packed. Boarding soon.</p>
    </main>
  )
}
