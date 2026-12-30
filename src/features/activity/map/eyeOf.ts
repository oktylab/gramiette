import type { Map as Canvas } from 'maplibre-gl'

const DEGREE = Math.PI / 180

// px from the eye to the middle of the map.
export const eyeOf = (map: Canvas): number =>
  map.getCanvas().clientHeight / 2 / Math.tan((map.getVerticalFieldOfView() * DEGREE) / 2)
