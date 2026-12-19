import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TIER_IDS, type Prompt, type Release } from '../src/game/types.ts'
import { validateAll } from '../src/game/validate.ts'

const data = join(import.meta.dirname, '../src/data')
const read = (path: string) => JSON.parse(readFileSync(join(data, path), 'utf8'))

const prompts: Prompt[] = readdirSync(join(data, 'prompts'))
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => read(`prompts/${f}`))
const releases: Release[] = read('releases.json')

const errors = validateAll(prompts, releases)
for (const p of prompts) {
  const spread = TIER_IDS.map((t) => p.answers.filter((a) => a.tier === t).length).join('/')
  console.log(`${p.id.padEnd(26)} ${String(p.answers.length).padStart(4)} answers  ${spread}`)
}
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n${errors.map((e) => `  ${e}`).join('\n')}`)
  process.exit(1)
}
console.log(`\n${prompts.length} prompts are valid.`)
