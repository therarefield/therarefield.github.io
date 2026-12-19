import { MAX_BALLOONS } from '../game/endless.ts'
import { useMessages } from '../i18n/index.ts'

/** Survival's lives. A lost one is an outline, so it does not rely on colour. */
export function Balloons({ left }: { left: number }) {
  const t = useMessages()
  return (
    <span className="balloons" role="img" aria-label={t.flight.balloons(left, MAX_BALLOONS)}>
      {Array.from({ length: MAX_BALLOONS }, (_, i) => (
        <svg key={`${i}${i < left}`} viewBox="0 0 20 26" className={i < left ? 'full' : 'lost'}>
          <path d="M10 1.500c5 0 8 3.600 8 8 0 4-3.500 7-5.500 9.500h-5C5.500 16.500 2 13.500 2 9.500c0-4.400 3-8 8-8Z" />
          {i < left && <path className="seam" d="M10 2c-3 4-3 12-1 17M10 2c3 4 3 12 1 17" />}
          <path className="basket" d="M7.500 21.500h5v3h-5z" />
        </svg>
      ))}
    </span>
  )
}
