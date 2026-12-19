import type { ShareDetails } from '../game/share.ts'
import { capital, type Messages } from '../i18n/index.ts'
import { makeFlightMap } from '../sky/flightMap.ts'
import { skyInk } from '../sky/palette.ts'

const [W, H] = [1080, 1350]
const DISPLAY = "'Sansita Swashed', Georgia, serif"
const BODY = "'Atkinson Hyperlegible', sans-serif"

/** The flight as a postcard. Like the text, it gives no answers away. */
export async function drawPicture({ title, height, where, rounds, streak = 0, link }: ShareDetails, t: Messages): Promise<Blob> {
  // Naming the text makes sure the accented half of each font is loaded too.
  const load = (font: string) => document.fonts.load(font, `${title}${height}${where}${t.tagline}${Object.values(t.places).join('')}${t.share.streak(1)}`)
  await Promise.all([load(`800 100px ${DISPLAY}`), load(`700 40px ${BODY}`), load(`400 40px ${BODY}`)])
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const map = makeFlightMap(rounds, { w: W, h: H, ground: 150, balloon: 430, head: 90, badge: 40, text: 26, words: t, heading: 420, scale: 1 })
  map.draw(ctx)

  const dark = skyInk(map.altitudeAt(280)) === 'cream'
  ctx.textBaseline = 'alphabetic'
  const write = (text: string, y: number, size: number, font: string, weight = 700, x = 70, max = W - 480) => {
    ctx.font = `${weight} ${size}px ${font}`
    // Very long flights have very long numbers.
    const fit = Math.min(1, max / ctx.measureText(text).width)
    ctx.font = `${weight} ${size * fit}px ${font}`
    ctx.fillText(text, x, y)
  }
  ctx.fillStyle = dark ? '#fff8ea' : '#2c2a35'
  write('Rarefied', 150, 112, DISPLAY, 800)
  write(capital(title), 208, 36, BODY, 400)
  write(height, 350, 124, DISPLAY, 800)
  write(`${where}${streak > 1 ? ` · ${t.share.streak(streak)}` : ''}`, 408, 38, BODY)
  ctx.fillStyle = '#2c2a35'
  write(t.tagline, H - (link ? 80 : 58), 36, BODY, 700, 70, W - 140)
  if (link) write(link.replace(/^https?:\/\//, '').replace(/\/$/, ''), H - 34, 30, BODY, 400, 70, W - 140)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made'))), 'image/png'))
}
