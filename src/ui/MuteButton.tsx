import { toggleMuted, useMuted } from '../audio/sound.ts'
import { useMessages } from '../i18n/index.ts'

export function MuteButton({ inFlight }: { inFlight: boolean }) {
  const t = useMessages()
  const muted = useMuted()
  return (
    <button className={`mute${inFlight ? ' in-flight' : ''}`} aria-pressed={muted} aria-label={t.mute} onClick={toggleMuted}>
      <svg viewBox="0 0 24 24" className="tier-icon" aria-hidden="true">
        <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z" />
        {muted ? <path d="m16 9.500 5 5m0-5-5 5" /> : <path d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.700a7.500 7.500 0 0 1 0 10.600" />}
      </svg>
    </button>
  )
}
