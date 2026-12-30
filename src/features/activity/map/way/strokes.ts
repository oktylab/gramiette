import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { reducedMotion } from '@/page/app/look/LessMotion'

// px: how much wider its edge is, how thin the line over a break is and how that is dashed, as shares of the way
const EDGE = 3
const GAP = 0.6
const DASH = [0.6, 1.4]

interface Way {
  width: number
  halo: number
  haloAlpha: number
  gap: number
  dash: number[]
}

export const wayOf = ({ wayWidth: width, wayEdge }: MapFine): Way => ({
  width,
  halo: width + EDGE,
  haloAlpha: wayEdge / 100,
  gap: width * GAP,
  dash: DASH.map((share) => share * width),
})
// One soft blink of what is not sure yet, and how faint it gets.
const BLINK = { ms: 1700, faint: 0.25, full: 0.75 }

interface Stroke {
  color: string
  width: number
  dash?: number[]
  alpha?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stroke(
  pen: CanvasRenderingContext2D,
  path: Path2D,
  { color, width, dash = [], alpha = 1 }: Stroke,
): void {
  if (!alpha) return
  pen.globalAlpha *= alpha
  pen.strokeStyle = color
  pen.lineWidth = width
  pen.setLineDash(dash)
  pen.stroke(path)
  pen.globalAlpha /= alpha
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawEnd(
  pen: CanvasRenderingContext2D,
  path: Path2D,
  { ink, way, strength }: { ink: MapInk; way: Way; strength: number },
): void {
  pen.globalAlpha = strength
  stroke(pen, path, { color: ink.halo, width: way.halo, alpha: way.haloAlpha })
  stroke(pen, path, { color: ink.way, width: way.width })
  pen.globalAlpha = 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blink(): number {
  if (reducedMotion()) return BLINK.full
  const wave = (1 + Math.cos((2 * Math.PI * performance.now()) / BLINK.ms)) / 2
  return BLINK.faint + (BLINK.full - BLINK.faint) * wave
}
