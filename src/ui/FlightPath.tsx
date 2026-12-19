import { useEffect, useRef } from 'react'
import { altitude } from '../game/scoring.ts'
import { outcomeOf } from '../game/stats.ts'
import { getTier } from '../game/tiers.ts'
import type { RoundResult } from '../game/types.ts'
import { makeFlightMap } from '../sky/flightMap.ts'
import { metres } from './format.ts'

const DRAW_MS = 1800

/** The flight that was just flown, drawn as a map. */
export function FlightPath({ rounds }: { rounds: readonly RoundResult[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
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
      const { draw } = makeFlightMap(rounds, { w, h, ground: 24, balloon: 84, head: 10, badge: 14, text: 12, scale })
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      const tick = (now: number) => {
        start ??= now
        const p = calm ? 1 : Math.min(1, Math.max(0, (now - start) / DRAW_MS))
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
        draw(ctx, p * (2 - p))
        if (p < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    const resizer = new ResizeObserver(paint)
    // Canvas text needs its font before drawing, or it falls back for good.
    void document.fonts.load("700 12px 'Atkinson Hyperlegible'").finally(() => {
      if (!gone) resizer.observe(el)
    })
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      resizer.disconnect()
    }
  }, [rounds])

  const steps = rounds.map((r) => {
    const o = outcomeOf(r)
    return o === 'turbulence' ? 'Turbulence' : getTier(o).name
  })
  return (
    <canvas ref={canvas} className="flight-path" role="img"
      aria-label={`Flight path, climbing to ${metres(altitude(rounds))}: ${steps.join(', ')}.`} />
  )
}
