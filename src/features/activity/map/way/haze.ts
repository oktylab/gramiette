import type { Map as Canvas } from 'maplibre-gl'
import { eyeOf } from '@/features/activity/map/eyeOf'

const DEGREE = Math.PI / 180
const STOPS = 16
// How fast it closes: at full strength little is left of what is half as far again as the middle.
const THICK = 6

// The further away a line of the screen is than the middle of the map, the more of it is the colour of the ground. It lies
// under the way, over everything else.
export function drawHaze(pen: CanvasRenderingContext2D, map: Canvas, color: string, strength: number): void {
  const { clientWidth } = map.getCanvas()
  const middle = map.project(map.getCenter()).y
  const eye = eyeOf(map)
  const lean = Math.tan(map.getPitch() * DEGREE)
  if (middle <= 0 || !lean) return
  const air = pen.createLinearGradient(0, 0, 0, middle)
  for (let i = 0; i <= STOPS; i++) {
    const left = 1 - ((middle * (1 - i / STOPS)) / eye) * lean
    // nothing is left over the edge of the world
    const share = left <= 0 ? 1 : 1 - Math.exp(-strength * THICK * (1 / left - 1))
    const alpha = Math.round(255 * share)
      .toString(16)
      .padStart(2, '0')
    air.addColorStop(i / STOPS, `${color}${alpha}`)
  }
  pen.fillStyle = air
  pen.fillRect(0, 0, clientWidth, middle)
}
