import { placeIndex, placeNumber, type Place } from '../game/places.ts'
import { createStore } from '../state/persist.ts'
import { cs } from './cs.ts'
import { en, type Messages } from './en.ts'

export type { Messages }
export const LANGUAGES = { en: { label: 'EN', name: 'English' }, cs: { label: 'CZ', name: 'Čeština' } } as const
export type Language = keyof typeof LANGUAGES

const dictionaries: Record<Language, Messages> = { en, cs }
const store = createStore<Language>('rarefied:language:v1', (saved) => (saved === 'cs' ? 'cs' : 'en'))

/** Screen readers pick their voice, and browsers their hyphenation, from this. */
const label = () => {
  if (typeof document !== 'undefined') document.documentElement.lang = store.get()
}
label()
if (typeof window !== 'undefined') window.addEventListener('storage', label)

export const useLanguage = store.use
export const useMessages = (): Messages => dictionaries[store.use()]
export function setLanguage(language: Language): void {
  store.set(language)
  label()
}

export const placeLabel = (t: Messages, p: Place): [name: string, where: string] =>
  p.sector === undefined ? t.places[p.name]! : t.sector(p.sector, p.name)
/** Where a given altitude puts you, in words. */
export const whereabouts = (t: Messages, m: number): string =>
  m <= 0 ? t.ground : placeLabel(t, placeNumber(placeIndex(m)))[1]
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
