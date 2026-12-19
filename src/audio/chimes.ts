import type { TierId } from '../game/types.ts'

/** Notes as [frequency in Hz, start in seconds]. Each tier reaches higher than the last. */
const C5 = 523.25
const step = (semitones: number) => C5 * 2 ** (semitones / 12)

export const CHIMES: Record<TierId, readonly (readonly [number, number])[]> = {
  pigeon: [[step(-10), 0], [step(-13), 0.16]],
  kite: [[step(-5), 0], [step(0), 0.1]],
  cloudbreaker: [[step(0), 0], [step(4), 0.09], [step(7), 0.18]],
  jetstream: [[step(2), 0], [step(7), 0.08], [step(11), 0.16], [step(14), 0.24]],
  aurora: [[step(4), 0], [step(7), 0.09], [step(11), 0.18], [step(16), 0.27], [step(19), 0.4]],
  outOfThisWorld: [[step(0), 0], [step(7), 0.08], [step(12), 0.16], [step(16), 0.24], [step(19), 0.32], [step(24), 0.44], [step(28), 0.6]],
}
