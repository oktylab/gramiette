import { queryOptions } from '@tanstack/react-query'
import { mapAlongSaved } from '@/frontend/services/map/along/mapAlongSaved'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const mapAlongQueries = {
  saved: (id: string) =>
    queryOptions({
      queryKey: ['map', 'along', id, mapOffline.now().maps.flatMap(({ packs }) => Object.keys(packs))],
      queryFn: () => mapAlongSaved(id),
      staleTime: 'static',
    }),
}
