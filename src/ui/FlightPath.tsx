import { useEffect, useRef } from 'react'
import { altitude } from '../game/scoring.ts'
import { outcomeOf } from '../game/stats.ts'
import type { RoundResult } from '../game/types.ts'
import { useMessages } from '../i18n/index.ts'
import { makeFlightMap } from '../sky/flightMap.ts'

const DRAW_MS = 1800

/** The flight that was just flown, drawn as a map. */
export function FlightPath({ rounds }: { rounds: readonly RoundResult[] }) {
  const t = useMessages()
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Changing language redraws the labels, not the whole flight. */
  const flown = useRef(false)
  useEffect(() => {
    const el = canvas.current!
    let frame = 0
    let width = 0
    let start: number | null = null
    let gone = false
    const paint = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (gone || !w || w === width) return
      width = w
      cancelAnimationFrame(frame)
      const scale = Math.min(2, devicePixelRatio || 1)
      el.width = Math.round(w * scale)
      el.height = Math.round(h * scale)
      const ctx = el.getContext('2d')!
      const { draw } = makeFlightMap(rounds, { w, h, ground: 24, balloon: 84, head: 10, badge: 14, text: 12, words: t, scale })
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      const tick = (now: number) => {
        start ??= now
        const p = calm || flown.current ? 1 : Math.min(1, Math.max(0, (now - start) / DRAW_MS))
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
        draw(ctx, p * (2 - p))
        flown.current ||= p === 1
        if (p < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    const resizer = new ResizeObserver(paint)
    // Canvas text needs its font before drawing, or it falls back for good.
    void document.fonts.load("700 12px 'Atkinson Hyperlegible'", Object.values(t.places).join('')).finally(() => {
      if (!gone) resizer.observe(el)
    })
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      resizer.disconnect()
    }
  }, [rounds, t])

  const steps = rounds.map((r) => t.tiers[outcomeOf(r)].name)
  return (
    <canvas ref={canvas} className="flight-path" role="img"
      aria-label={t.results.path(altitude(rounds), steps)} />
  )
}
