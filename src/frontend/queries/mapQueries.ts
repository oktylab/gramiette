import { queryOptions } from '@tanstack/react-query'
import { QUERY_TIMES } from '@/frontend/config/query/queryTimes'
import { mapAreaName } from '@/frontend/services/map/offline/mapAreaName'
import { mapAreaSizes } from '@/frontend/services/map/offline/mapAreaSizes'
import { mapInTime } from '@/frontend/services/map/offline/mapInTime'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import type { MapArea } from '@/frontend/utils/map/mapArea'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const mapQueries = {
  areaName: (area: MapArea) =>
    queryOptions({
      queryKey: ['map', 'areaName', area],
      queryFn: () => mapInTime(() => mapAreaName(area)),
      staleTime: ({ state }) => (state.data === null ? QUERY_TIMES.nothingMs : 'static'),
    }),
  areaSizes: (area: MapArea) => {
    const whole = mapOffline.now().maps.flatMap(({ id, isWhole }) => (isWhole ? [id] : []))
    return queryOptions({
      queryKey: ['map', 'areaSizes', area, whole],
      queryFn: () => mapInTime((signal) => mapAreaSizes(area, signal)),
      staleTime: ({ state }) => (state.data === null ? QUERY_TIMES.nothingMs : 'static'),
    })
  },
}
