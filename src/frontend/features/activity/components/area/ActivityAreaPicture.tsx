import { type ReactElement, useMemo } from 'react'
import type { MapLayerId } from '@/frontend/config/map/mapOffline'
import { ACTIVITY_AREA_LOOKS } from '@/frontend/features/activity/config/activityMap'
import type { ActivityAreaPlace } from '@/frontend/features/activity/services/ActivityAreaPlaces'
import {
  activityAreaHills,
  activityAreaHouses,
  activityAreaStreets,
} from '@/frontend/features/activity/utils/view/activityAreaShapes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaPictureProps {
  layer: MapLayerId
  place: ActivityAreaPlace
  share: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaPicture({ layer, place, share }: ActivityAreaPictureProps): ReactElement {
  const shapesAt = useMemo(() => {
    if (layer === 'streets') return activityAreaStreets(place.streets, place.spin)
    return layer === 'houses'
      ? activityAreaHouses(place.houses, place.spin)
      : activityAreaHills(place.hills, place.spin)
  }, [layer, place])
  const percent = Math.round(100 * share)
  const paths = useMemo(
    () =>
      shapesAt(percent / 100).map(({ id, kind, d, isHere, ink }) => (
        <path key={id} d={d} style={ink} data-here={isHere ? '' : undefined} className={ACTIVITY_AREA_LOOKS[kind]} />
      )),
    [shapesAt, percent],
  )
  return (
    <svg
      viewBox="0 0 104 104"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="absolute inset-7 size-[calc(100%-14px)] rounded-tile bg-card-2 [stroke-linecap:round] [stroke-linejoin:round]"
    >
      {paths}
    </svg>
  )
}
