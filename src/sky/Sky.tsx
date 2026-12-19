import { useEffect, useRef } from 'react'
import { SkyScene, type SkyView } from './scene.ts'

/** A fine paper grain, made once and laid over the canvas by CSS. */
function grain(): string {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 160
  const ctx = tile.getContext('2d')!
  const pixels = ctx.createImageData(160, 160)
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3)
    pixels.data[i + 3] = Math.random() * 22
  }
  ctx.putImageData(pixels, 0, 0)
  return `url(${tile.toDataURL()})`
}

export function Sky(view: SkyView) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const scene = useRef<SkyScene>(null)
  const first = useRef(view)

  useEffect(() => {
    overlay.current!.style.backgroundImage = grain()
    scene.current = new SkyScene(canvas.current!, first.current)
    return () => scene.current?.destroy()
  }, [])
  const { altitude, screen, reaction, suspense, climbMs } = view
  useEffect(
    () => scene.current?.update({ altitude, screen, reaction, suspense, climbMs }),
    [altitude, screen, reaction, suspense, climbMs],
  )

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvas} />
      <div ref={overlay} className="grain" />
    </div>
  )
}
