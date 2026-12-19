import { useEffect, useRef, useState } from 'react'
import { ease } from '../sky/scene.ts'

/** The current time, refreshed every `everyMs`. */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}

/** A number that glides to each new target, in step with the balloon. */
export function useGlide(target: number, ms: number): number {
  const [value, setValue] = useState(target)
  const shown = useRef(target)
  useEffect(() => {
    const from = shown.current
    const show = (v: number) => setValue((shown.current = v))
    if (from === target) return
    if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(target)
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(t) {
      const p = Math.min(1, Math.max(0, (t - start) / ms))
      show(Math.round(from + (target - from) * ease(p)))
      if (p < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, ms])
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
      // A phone on its side with the keyboard up has room for the prompt and little else.
      document.documentElement.toggleAttribute('data-cramped', view.height < 260)
    }
    update()
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
      root.removeProperty('--view-height')
      root.removeProperty('--view-top')
      document.documentElement.removeAttribute('data-cramped')
    }
  }, [])
}
