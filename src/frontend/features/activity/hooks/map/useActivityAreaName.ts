import { useQuery } from '@tanstack/react-query'
import { mapQueries } from '@/frontend/queries/mapQueries'
import type { MapArea } from '@/frontend/utils/map/mapArea'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityAreaName(area: MapArea): string {
  const { data } = useQuery({
    ...mapQueries.areaName(area),
    placeholderData: (name, query) => (query?.queryKey[2].id === area.id ? name : undefined),
  })
  return data ?? ''
}
