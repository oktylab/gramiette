import type { MapView } from '@/features/activity/map/mapView'
import { isChanged } from '@/features/activity/map/fine/tuneMap'
import { LOOKS } from './isRestyled.const'

// The map itself is drawn in another way, and not only what lies on it.
export const isRestyled = (before: MapView, view: MapView): boolean =>
  LOOKS.some((key) => view[key] !== before[key]) || isChanged(before.fine, view.fine, 'groundSharpness')
