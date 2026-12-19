import { useEffect, type ReactNode } from 'react'
import { play } from '../audio/sound.ts'
import { timeLeft, type ActiveRound } from '../game/round.ts'
import { placeIndex, placeNumber, PLACES } from '../game/places.ts'
import { EDGE_OF_SPACE_M } from '../game/scoring.ts'
import { expire, type Ticket } from '../state/journey.ts'
import { placeLabel, useMessages, whereabouts } from '../i18n/index.ts'
import { useGlide, useNow } from './hooks.ts'

const polar = (degrees: number, r: number): [number, number] => {
  const a = ((degrees - 90) * Math.PI) / 180
  return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]
}

/** A brass-rimmed flight instrument, 100 units across. */
function Dial({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg className={`dial ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7dc97" />
          <stop offset="0.45" stopColor="#b98537" />
          <stop offset="0.6" stopColor="#8a5c24" />
          <stop offset="1" stopColor="#e3b862" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="49" fill="url(#brass)" />
      <circle cx="50" cy="50" r="42.500" fill="#232842" stroke="#5b3d1a" strokeWidth="1.200" />
      {children}
      <path d="M19 35a34 34 0 0 1 44-16A46 46 0 0 0 19 35Z" fill="#fff" opacity="0.13" />
    </svg>
  )
}

/** Long hand: thousands of metres. Short hand: tens of thousands. */
function AltimeterDial({ height }: { height: number }) {
  return (
    <Dial className="altimeter-dial">
      {Array.from({ length: 50 }, (_, i) => {
        const major = i % 5 === 0
        const [x1, y1] = polar(i * 7.2, 41)
        const [x2, y2] = polar(i * 7.2, major ? 35 : 38.5)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f8ecd2" strokeWidth={major ? 1.6 : 0.7} />
      })}
      {Array.from({ length: 10 }, (_, n) => {
        const [x, y] = polar(n * 36, 28.5)
        return (
          <text key={n} x={x} y={y} dy="3.6" textAnchor="middle" fontSize="10" fontWeight="700" fill="#f8ecd2">
            {n}
          </text>
        )
      })}
      <text x="50" y="67" textAnchor="middle" fontSize="5.500" fill="#c9bfae">
        ×1000 m
      </text>
      <path d="M50 27 53 52h-6Z" fill="#f2c14e" transform={`rotate(${(height / 100_000) * 360} 50 50)`} />
      <path d="M50 12 51.800 55h-3.600Z" fill="#ff7d55" transform={`rotate(${(height / 10_000) * 360} 50 50)`} />
      <circle cx="50" cy="50" r="4" fill="url(#brass)" />
    </Dial>
  )
}

const ZONES = PLACES.filter((p) => p.at <= EDGE_OF_SPACE_M)

/** Below space the scale shows the whole sky. Beyond it, the way to the next place. */
function scaleFor(height: number) {
  if (height < EDGE_OF_SPACE_M) return { marks: ZONES, from: 0, to: EDGE_OF_SPACE_M }
  const i = placeIndex(height)
  const marks = [placeNumber(i), placeNumber(i + 1)]
  return { marks, from: marks[0]!.at, to: marks[1]!.at }
}

interface AltimeterProps { height: number; climbMs: number; label: string; endless: boolean; children?: ReactNode }

export function Altimeter({ height, climbMs, label, endless, children }: AltimeterProps) {
  const t = useMessages()
  const shown = useGlide(height, climbMs)
  // The daily ends around the edge of space, so its scale never moves on.
  const { marks, from, to } = scaleFor(endless ? shown : Math.min(shown, EDGE_OF_SPACE_M - 1))
  const share = (m: number) => `${Math.min(100, ((m - from) / (to - from)) * 100)}%`
  return (
    <header className="panel cockpit">
      <div className="count-row">
        <h1 className="count">{label}</h1>
        {children}
      </div>
      <p className="altitude">
        <span>
          <strong>{t.metres(shown)}</strong> <span className="where">{whereabouts(t, shown)}</span>
        </span>
      </p>
      <div className="track" aria-hidden="true">
        <i style={{ width: share(shown) }} />
        {marks.slice(1, -1).map((p) => (
          <b key={p.at} style={{ left: share(p.at) }} />
        ))}
      </div>
      <div className="gauge-side" aria-hidden="true">
        <AltimeterDial height={shown} />
        <div className="ladder">
          <i style={{ bottom: share(shown) }} />
          {marks.map((p) => (
            <span key={p.at} style={{ bottom: share(p.at) }} className={shown >= p.at ? 'passed' : undefined}>
              {placeLabel(t, p)[0]}
            </span>
          ))}
        </div>
      </div>
    </header>
  )
}

/** Free Flight without a timer: the tank never empties. */
export const FullTank = () => {
  const t = useMessages()
  return (
  <div className="fuel">
    <Dial className="fuel-dial">
      <path d="M20.600 67A34 34 0 1 1 79.400 67" fill="none" stroke="#f5a640" strokeWidth="7" />
      <path d="M50 19 51.700 52h-3.400Z" fill="#fff4dc" transform="rotate(120 50 50)" />
      <circle cx="50" cy="50" r="3.500" fill="url(#brass)" />
      <path d="M50 73c-3-5-11-6-11 0s8 5 11 0 11-6 11 0-8 5-11 0Z" fill="none" stroke="#fff4dc" strokeWidth="3" />
    </Dial>
    <span className="sr-only">{t.flight.noLimit}</span>
  </div>
  )
}

/** The burner's fuel gauge is the round timer. */
export function FuelGauge({ ticket, round, durationMs }: { ticket: Ticket; round: ActiveRound; durationMs: number }) {
  const t = useMessages()
  const left = timeLeft(round, useNow(100))
  const seconds = Math.ceil(left / 1000)
  const low = seconds <= 5
  const empty = left <= 0
  useEffect(() => {
    if (empty) expire(ticket)
  }, [empty, ticket])
  useEffect(() => {
    if (low && seconds > 0) play((s) => s.tick())
  }, [low, seconds])

  const angle = -120 + (left / durationMs) * 240
  const arc = (from: number, to: number) => {
    const [x0, y0] = polar(from, 34)
    const [x1, y1] = polar(to, 34)
    return `M${x0} ${y0}A34 34 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`
  }
  return (
    <div className={`fuel${low ? ' low' : ''}`}>
      <Dial className="fuel-dial">
        <path d={arc(-120, 120)} fill="none" stroke="#f8ecd2" strokeOpacity="0.28" strokeWidth="7" />
        <path d={arc(-120, -72)} fill="none" stroke="#ff6a45" strokeWidth="7" />
        {angle > -119 && <path d={arc(-120, angle)} fill="none" stroke={low ? '#ff6a45' : '#f5a640'} strokeWidth="7" />}
        <path d="M50 19 51.700 52h-3.400Z" fill="#fff4dc" transform={`rotate(${angle} 50 50)`} />
        <circle cx="50" cy="50" r="3.500" fill="url(#brass)" />
        <text x="50" y="78" textAnchor="middle" fontSize="24" fontWeight="700" fill="#fff4dc">
          {seconds}
        </text>
        <text x="24" y="82" textAnchor="middle" fontSize="9" fill="#ff9a7c" fontWeight="700">E</text>
        <text x="76" y="82" textAnchor="middle" fontSize="9" fill="#f8ecd2" fontWeight="700">F</text>
      </Dial>
      <span className="sr-only" role="status">
        {low ? t.flight.fuelLeft(5) : seconds <= 10 ? t.flight.fuelLeft(10) : ''}
      </span>
    </div>
  )
}
