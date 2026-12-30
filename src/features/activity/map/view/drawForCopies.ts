import type { Map as Canvas } from 'maplibre-gl'
import { COPYING } from '@/page/gestures/pages/pageCopy'

// A page that slides away is a copy, and the map is only there to copy right after it was drawn. One that still loads is
// not worth a tap that waits.
export function drawForCopies(map: Canvas): void {
  map.getCanvas().addEventListener(COPYING, () => {
    if (map.loaded()) map.redraw()
  })
}
