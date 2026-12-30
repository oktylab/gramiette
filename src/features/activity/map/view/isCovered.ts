import type { MapView } from '@/features/activity/map/mapView'

// The panel lies over another part of the map than before.
export const isCovered = ({ covered: before }: MapView, { covered }: MapView): boolean =>
  covered.bottom !== before.bottom || covered.right !== before.right
