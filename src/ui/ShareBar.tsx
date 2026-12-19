import { useState } from 'react'
import { shareText, type ShareDetails } from '../game/share.ts'
import { useMessages } from '../i18n/index.ts'
import { drawPicture } from './picture.ts'

/** The game's address, once it has a public one. */
const home = (): string | null =>
  /^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname) || !location.protocol.startsWith('http')
    ? null
    : location.origin + location.pathname

export function ShareBar({ fileName, ...details }: ShareDetails & { fileName: string }) {
  const t = useMessages()
  const [note, setNote] = useState<'promise' | 'copied' | 'byHand' | 'saved' | 'failed'>('promise')
  const [byHand, setByHand] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const full = { ...details, link: home() }
  const text = shareText(full, t)

  const share = async () => {
    setNote('promise')
    // The system share sheet suits phones; on a desktop, pasting is quicker.
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ text })
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setNote('copied')
    } catch {
      setByHand(true)
      setNote('byHand')
    }
  }
  const save = async () => {
    setNote('promise')
    setDrawing(true)
    try {
      const url = URL.createObjectURL(await drawPicture(full, t))
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileName}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setNote('saved')
    } catch {
      setNote('failed')
    }
    setDrawing(false)
  }

  return (
    <div className="share">
      <button className="primary" onClick={() => void share()}>{t.share.share}</button>
      <button className="secondary" disabled={drawing} onClick={() => void save()}>{t.share.save}</button>
      {byHand && <textarea readOnly value={text} rows={text.split('\n').length} aria-label={t.share.text} onFocus={(e) => e.target.select()} />}
      <p className="note" role="status">{t.share[note]}</p>
    </div>
  )
}
