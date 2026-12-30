import type { Map as Canvas, PaddingOptions } from 'maplibre-gl'
import { type Area, edgesOf } from '@/page/map/offline/area'

// px around it
const EDGE = 44

// All of a place, seen from straight above.
export function showArea(canvas: Canvas, area: Area, padding: PaddingOptions, duration: number): void {
  canvas.setPadding(padding)
  canvas.fitBounds(edgesOf(area), { pitch: 0, bearing: 0, padding: EDGE, duration })
}
