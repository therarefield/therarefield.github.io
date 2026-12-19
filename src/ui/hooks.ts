import { useEffect, useState } from 'react'

/** The current time, refreshed every `everyMs`. */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}

/** Counts from one number to another. Jumps straight there for reduced motion. */
export function useCountUp(from: number, to: number, ms = 900): number {
  const [value, setValue] = useState(from)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(to)
      return
    }
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(t) {
      const p = Math.min(1, Math.max(0, (t - start) / ms))
      setValue(Math.round(from + (to - from) * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [from, to, ms])
  return value
}

/**
 * Tracks the part of the screen the on-screen keyboard leaves free. iOS slides
 * the keyboard over the page without resizing it, so CSS units are not enough.
 */
export function useVisibleArea(): void {
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const root = document.documentElement.style
    const update = () => {
      root.setProperty('--view-height', `${view.height}px`)
      root.setProperty('--view-top', `${view.offsetTop}px`)
    }
    update()
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
      root.removeProperty('--view-height')
      root.removeProperty('--view-top')
    }
  }, [])
}
