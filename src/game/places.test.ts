import { expect, it } from 'vitest'
import { placeIndex, placeNumber, PLACES } from './places.ts'

it('finds the place for any altitude', () => {
  const at = (m: number) => placeNumber(placeIndex(m)).name
  expect([0, 11_999, 12_000, 100_000, 139_999, 140_000].map(at)).toEqual(['Meadow', 'Meadow', 'Cloud tops', 'Space', 'Space', 'The Moon'])
})

it('never runs out, and keeps changing', () => {
  for (let i = 1; i < 5_000; i++) {
    const [a, b] = [placeNumber(i - 1), placeNumber(i)]
    expect(b.at).toBeGreaterThan(a.at)
    expect(placeIndex(b.at)).toBe(i)
    expect(placeIndex(b.at - 1)).toBe(i - 1)
    expect(b.name).not.toBe(a.name)
    if (i > PLACES.length) expect(b.body, `${i}`).not.toBe(a.body)
  }
  expect(placeNumber(900)).toEqual(placeNumber(900))
})
