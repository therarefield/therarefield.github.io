export type Screen = 'home' | 'flight' | 'results'

/** Where the bottom of the basket sits, and how tall the whole balloon is, in CSS pixels. */
export interface Layout { x: number; y: number; size: number }

/** Mirrors the breakpoints in app.css: beside the panel when wide, around it when narrow. */
export function balloonLayout(screen: Screen, w: number, h: number): Layout {
  if (w >= 900 || (w >= 640 && h <= 500)) return { x: w * 0.71, y: h * 0.9, size: Math.min(h * 0.8, w * 0.48) }
  switch (screen) {
    case 'home': {
      const y = h - 342
      // Small phones show a smaller title and no tagline.
      const top = h < 700 ? 88 : 208
      return { x: w / 2, y, size: Math.max(120, Math.min(y - top, w)) }
    }
    case 'flight':
      return { x: w / 2, y: h - 22, size: Math.max(210, Math.min(h - 470, w)) }
    case 'results':
      return { x: w / 2, y: 232, size: 212 }
  }
}
