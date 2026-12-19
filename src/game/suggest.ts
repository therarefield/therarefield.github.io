import type { Prompt } from './types.ts'

/** The rarest answers to a prompt, leaving out the one that was given. The data lists the best known of them first. */
export function rarestAnswers(prompt: Prompt, given?: string, count = 3): string[] {
  const out: string[] = []
  for (const tier of ['outOfThisWorld', 'aurora', 'jetstream'] as const) {
    for (const a of prompt.answers) {
      if (out.length === count) return out
      if (a.tier === tier && a.name !== given) out.push(a.name)
    }
  }
  return out
}
