import type { Prompt } from '../game/types.ts'
import type { Language } from '../i18n/index.ts'

type Data = typeof import('./all.ts')

let data: Data | undefined
let loading: Promise<void> | undefined

/** The prompts are most of the download, so they arrive after the first screen is up. */
export const loadPrompts = (): Promise<void> =>
  (loading ??= import('./all.ts').then((all) => void (data = all)))

export const promptsReady = (): boolean => data !== undefined

/** Only for screens that wait for the prompts first; see App. */
export function promptData(): Data {
  if (!data) throw new Error('Prompts are not loaded yet')
  return data
}

export const promptText = (prompt: Prompt, language: Language): string =>
  (language === 'cs' && promptData().promptsCs[prompt.id]) || prompt.text
