import { useState } from 'react'
import { shareText, type ShareDetails } from '../game/share.ts'
import { drawPicture } from './picture.ts'

/** The game's address, once it has a public one. */
const home = (): string | null =>
  /^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname) || !location.protocol.startsWith('http')
    ? null
    : location.origin + location.pathname

export function ShareBar({ fileName, ...details }: ShareDetails & { fileName: string }) {
  const [note, setNote] = useState('')
  const [byHand, setByHand] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const full = { ...details, link: home() }
  const text = shareText(full)

  const share = async () => {
    setNote('')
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
      setNote('Copied. Paste it anywhere.')
    } catch {
      setByHand(true)
      setNote("Your browser won't let us copy. Copy the text above.")
    }
  }
  const save = async () => {
    setNote('')
    setDrawing(true)
    try {
      const url = URL.createObjectURL(await drawPicture(full))
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileName}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setNote('Picture saved.')
    } catch {
      setNote("The picture couldn't be made. Try again.")
    }
    setDrawing(false)
  }

  return (
    <div className="share">
      <button className="primary" onClick={() => void share()}>Share result</button>
      <button className="secondary" disabled={drawing} onClick={() => void save()}>Save picture</button>
      {byHand && <textarea readOnly value={text} rows={text.split('\n').length} aria-label="Your result" onFocus={(e) => e.target.select()} />}
      <p className="note" role="status">{note || 'Neither gives away the prompts or answers.'}</p>
    </div>
  )
}
