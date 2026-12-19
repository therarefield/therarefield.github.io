import { useSyncExternalStore } from 'react'
import { Synth } from './synth.ts'

const KEY = 'rarefied:muted'
const listeners = new Set<() => void>()
let ctx: AudioContext | null = null
let synth: Synth | null = null
let altitude = 0
let muted = false
try {
  muted = localStorage.getItem(KEY) === '1'
} catch {
  // Storage blocked: start with sound on.
}

/** Silence costs nothing: the whole audio graph sleeps when muted or hidden. */
function settle(): void {
  if (!ctx) return
  if (muted || document.hidden) void ctx.suspend()
  else void ctx.resume()
}

/** Browsers, and good manners, want a tap or key press before any sound. */
function unlock(): void {
  if (muted) return
  if (!ctx) {
    ctx = new AudioContext()
    synth = new Synth(ctx)
    synth.wind(altitude)
  }
  settle()
}
for (const event of ['pointerdown', 'keydown'] as const) addEventListener(event, unlock, { capture: true })
document.addEventListener('visibilitychange', settle)

/** Plays a sound, or does nothing while muted or before the first interaction. */
export function play(make: (synth: Synth) => void): void {
  if (synth && !muted && !document.hidden) make(synth)
}

export function setWind(metres: number): void {
  altitude = metres
  synth?.wind(metres)
}

export function toggleMuted(): void {
  muted = !muted
  try {
    localStorage.setItem(KEY, muted ? '1' : '0')
  } catch {
    // The choice still holds for this visit.
  }
  if (muted) settle()
  else unlock()
  for (const notify of listeners) notify()
}

export const useMuted = (): boolean =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => muted,
  )
