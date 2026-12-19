import { useCallback, useEffect, useRef, useState } from 'react'
import { play } from '../audio/sound.ts'
import { HURRY_MS, timelineFor, type Stage } from '../game/reveal.ts'
import type { RoundResult } from '../game/types.ts'
import type { Journey } from '../state/journey.ts'

export interface Reveal {
  /** Null while a prompt is open. */
  stage: Stage | null
  climbMs: number
  skip: () => void
}

const announce = (result: RoundResult) =>
  play((s) => (result.kind === 'answered' ? s.chime(result.tier) : s.turbulence()))

/** Runs the clock that the card, camera, altimeter and sound all follow. */
export function useReveal(run: Journey | undefined): Reveal {
  const result = run && !run.current ? run.rounds.at(-1) : undefined
  const key = result ? `${run!.ticket.mode}:${run!.id}:${run!.rounds.length}` : null
  const [state, setState] = useState<{ key: string | null; stage: Stage; hurried: boolean }>({
    key: null, stage: 'landed', hurried: false,
  })
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const latest = useRef(result)
  latest.current = result

  useEffect(() => {
    const landing = latest.current
    if (!key || !landing) return
    const { suspense, climb } = timelineFor(landing, matchMedia('(prefers-reduced-motion: reduce)').matches)
    setState({ key, stage: 'suspense', hurried: false })
    play((s) => s.suspense())
    timers.current = [
      setTimeout(() => {
        if (!climb) return
        setState({ key, stage: 'climb', hurried: false })
        play((s) => s.burner(climb / 1000))
      }, suspense),
      setTimeout(() => {
        setState({ key, stage: 'landed', hurried: false })
        announce(landing)
      }, suspense + climb),
    ]
    return () => timers.current.forEach(clearTimeout)
  }, [key])

  const skip = useCallback(() => {
    if (!key || !latest.current) return
    timers.current.forEach(clearTimeout)
    setState({ key, stage: 'landed', hurried: true })
    announce(latest.current)
  }, [key])

  // A result that has only just arrived is in suspense before its effect runs.
  const stage = !key ? null : state.key === key ? state.stage : 'suspense'
  const climb = result ? timelineFor(result, false).climb : 0
  return { stage, climbMs: state.hurried && state.key === key ? HURRY_MS : climb, skip }
}
