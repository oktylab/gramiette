import { useSuspenseQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useActivityCorrections } from './useActivityCorrections'
import { useActivityEditing } from './useActivityEditing'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { activityRead } from '@/frontend/features/activity/utils/parts/activityRead'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import type { Activity } from '@/shared/schemas/activity/activities'
import { activityQueries } from '@/frontend/queries/activityQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Saved {
  item: Activity
  way: ActivitySavedWay | null
  editing: ActivityEditing
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivitySavedWay(id: string): Saved {
  const { item } = useSuspenseQuery(activityQueries.get(id)).data
  const { kind, fixes, track, startedAt, startMoved } = item
  const recordedAt = Date.parse(startedAt) - startMoved * 1000
  const corrections = useActivityCorrections(item)
  const { all } = corrections
  const read = useMemo(
    () => activityRead(fixes, track, all) ?? activityRead(fixes, track, all.slice(0, -1)),
    [fixes, track, all],
  )
  const way = useMemo(() => read && { ...read, kind, recordedAt }, [read, kind, recordedAt])
  const editing = useActivityEditing(way, corrections)
  const { isOpen, close } = editing
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `close` changes nothing else
  useEffect(() => (isOpen ? navigationLayers.add(close) : undefined), [isOpen])
  return { item, way, editing }
}
