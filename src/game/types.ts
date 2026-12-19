export const TIER_IDS = [
  'pigeon',
  'kite',
  'cloudbreaker',
  'jetstream',
  'aurora',
  'outOfThisWorld',
] as const
export type TierId = (typeof TIER_IDS)[number]

export const CATEGORIES = [
  'geography',
  'animals',
  'food',
  'science',
  'music',
  'film',
  'sport',
  'games',
  'language',
  'history',
  'everyday',
] as const
export type Category = (typeof CATEGORIES)[number]

export interface Answer {
  name: string
  aliases?: string[]
  tier: TierId
}

export interface Prompt {
  id: string
  text: string
  category: Category
  answers: Answer[]
  /**
   * Guesses that honestly fit several answers ("Bush", "Congo"), mapped to the
   * answer names. The player is asked which one they meant.
   */
  shared?: Record<string, string[]>
}

/** A batch of prompts that joins the daily pool on a UTC date. */
export interface Release {
  from: string
  prompts: string[]
}

export type RoundResult =
  | { kind: 'answered'; promptId: string; guess: string; answer: string; tier: TierId }
  | { kind: 'turbulence'; promptId: string; guess: string | null; reason: 'invalid' | 'timeout' }

export type Mode = 'daily' | 'survival' | 'freeFlight'

export interface Run {
  mode: Mode
  /** UTC date, daily runs only. */
  date?: string
  rounds: RoundResult[]
}
