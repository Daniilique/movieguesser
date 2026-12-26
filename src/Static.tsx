import { useEffect, useRef } from 'react'

// Light greys only and a slow flicker: full black-and-white noise is hard on the eyes
const FRAME_MS = 120, DARKEST = 170, RANGE = 70

/** Untuned-TV noise filling its parent. One still frame for people who ask for less motion. */
export function Static({ w = 480, h = 240 }: { w?: number; h?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(w, h), px = new Uint32Array(image.data.buffer)
    const draw = () => {
      for (let i = 0; i < px.length; i++) { const v = DARKEST + Math.random() * RANGE | 0; px[i] = 0xff000000 | v << 16 | v << 8 | v }
      ctx.putImageData(image, 0, 0)
    }
    draw()
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0, last = 0
    const tick = (t: number) => { if (t - last >= FRAME_MS) { last = t; draw() } raf = requestAnimationFrame(tick) }
    const sync = () => { cancelAnimationFrame(raf); if (!still.matches) raf = requestAnimationFrame(tick) }
    sync()
    still.addEventListener('change', sync)
    return () => { cancelAnimationFrame(raf); still.removeEventListener('change', sync) }
  }, [w, h])
  return <canvas ref={canvas} className="static" width={w} height={h} aria-hidden="true" />
}
