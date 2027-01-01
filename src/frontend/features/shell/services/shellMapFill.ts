import type { QueryClient } from '@tanstack/react-query'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { MapFill } from '@/frontend/services/map/along/MapFill'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { queryRefresh } from '@/frontend/services/query/queryRefresh'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shellMapFill(client: QueryClient): () => void {
  let leave: (() => void) | null = null
  const refresh = (): void => {
    if (navigationLayers.isAny) {
      leave ??= navigationLayers.changes.subscribe(refresh)
      return
    }
    leave?.()
    leave = null
    void queryRefresh(client, QUERY_OUTDATES.activities)
  }
  const isOpen = (id: string): boolean => {
    const { queryKey } = activityQueries.get(id)
    return !!client.getQueryCache().find({ queryKey })?.isActive()
  }
  const stop = new MapFill({ isOpen, refresh }).start()
  return () => {
    stop()
    leave?.()
  }
}
