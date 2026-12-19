import { LANGUAGES, setLanguage, useLanguage, useMessages, type Language } from '../i18n/index.ts'

export function LanguageSwitch({ inFlight }: { inFlight: boolean }) {
  const current = useLanguage()
  const t = useMessages()
  return (
    <nav className={`languages${inFlight ? ' in-flight' : ''}`} aria-label={t.language}>
      {(Object.keys(LANGUAGES) as Language[]).map((id) => (
        <button
          key={id} lang={id} title={LANGUAGES[id].name} aria-label={`${LANGUAGES[id].label}, ${LANGUAGES[id].name}`}
          aria-pressed={id === current} onClick={() => setLanguage(id)}
          // Keeps the typing cursor in the answer box.
          onMouseDown={(e) => e.preventDefault()}
        >
          {LANGUAGES[id].label}
        </button>
      ))}
    </nav>
  )
}
