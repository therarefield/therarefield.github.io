export type Screen = 'home' | 'flight' | 'results'

/** Where the bottom of the basket sits, and how tall the whole balloon is, in CSS pixels. */
export interface Layout { x: number; y: number; size: number }

/** Mirrors the breakpoint in app.css: beside the panel when wide, around it when narrow. */
export function balloonLayout(screen: Screen, w: number, h: number): Layout {
  if (w >= 900) return { x: w * 0.71, y: h * 0.9, size: Math.min(h * 0.8, w * 0.48) }
  switch (screen) {
    case 'home': {
      const y = h - 285
      return { x: w / 2, y, size: Math.max(160, Math.min(y - 190, w)) }
    }
    case 'flight':
      return { x: w / 2, y: h - 22, size: Math.max(210, Math.min(h - 470, w)) }
    case 'results':
      return { x: w / 2, y: 232, size: 212 }
  }
}
