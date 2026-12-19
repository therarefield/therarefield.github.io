import type { Prompt, Release } from '../game/types.ts'
import releaseData from './releases.json'

const files = import.meta.glob<Prompt[]>('./prompts/*.json', { eager: true, import: 'default' })

export const prompts: Prompt[] = Object.values(files).flat()
export const releases: Release[] = releaseData
export const promptById: ReadonlyMap<string, Prompt> = new Map(prompts.map((p) => [p.id, p]))
export { promptsCs } from '../i18n/prompts.cs.ts'
