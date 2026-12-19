import { useMessages } from '../i18n/index.ts'

/** Shown while the prompts are on their way, which is seldom long. */
export function Loading({ failed }: { failed: boolean }) {
  const { loading: t } = useMessages()
  return (
    <main className="page results loading">
      <div className="panel" role="status">
        <h1>{failed ? t.failedTitle : t.title}</h1>
        <p>{failed ? t.failedText : t.text}</p>
        {failed && <button className="primary" onClick={() => location.reload()}>{t.retry}</button>}
      </div>
    </main>
  )
}
