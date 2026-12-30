import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { reducedMotion } from '@/page/app/look/LessMotion'

// px: how much wider its edge is
const EDGE = 3
// As shares of its width: where the phone said nothing the line has gaps, and where nothing counted there is hardly one.
const [DASH, GAP] = [0.5, 1.9]
const BREAK = { width: 0.45, dash: [0.01, 2.2] }

export interface WayLook {
  width: number
  halo: number
  haloAlpha: number
  /** where the phone said nothing: its width, a dash and a gap, as shares of the width */
  guess: { width: number; dash: number[] }
}

export const wayOf = ({ wayWidth: width, wayEdge, guessWidth, guessDash, guessGap }: MapFine): WayLook => ({
  width,
  halo: width + EDGE,
  haloAlpha: wayEdge / 100,
  guess: { width: guessWidth / 100, dash: [(DASH * guessDash) / 100, (GAP * guessGap) / 100] },
})

// One soft blink of what is not sure yet, and how faint it gets.
const BLINK = { ms: 1700, faint: 0.25, full: 0.75 }

export interface Stroke {
  color: string
  width: number
  dash?: number[]
  alpha?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function guessedStroke(is: 'guess' | 'break', { width, guess }: WayLook, color: string): Stroke {
  const look = is === 'guess' ? guess : BREAK
  return { color, width: width * look.width, dash: look.dash.map((share) => share * width) }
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
  pen.setLineDash([])
  pen.globalAlpha /= alpha
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawEnd(
  pen: CanvasRenderingContext2D,
  path: Path2D,
  { ink, way }: { ink: MapInk; way: WayLook },
): void {
  stroke(pen, path, { color: ink.halo, width: way.halo, alpha: way.haloAlpha })
  stroke(pen, path, { color: ink.way, width: way.width })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blink(): number {
  if (reducedMotion()) return BLINK.full
  const wave = (1 + Math.cos((2 * Math.PI * performance.now()) / BLINK.ms)) / 2
  return BLINK.faint + (BLINK.full - BLINK.faint) * wave
}
