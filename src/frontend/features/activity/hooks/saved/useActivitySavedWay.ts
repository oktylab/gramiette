import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useActivityCorrections } from './useActivityCorrections'
import { useActivityEditing } from './useActivityEditing'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { activityRead } from '@/frontend/features/activity/utils/parts/activityRead'
import { useUiLayer } from '@/frontend/hooks/ui/useUiLayer'
import type { Activity } from '@/shared/schemas/activity/activities'
import { withAlong } from '@/shared/calculations/activity/line/fixes'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { mapAlongQueries } from '@/frontend/queries/mapAlongQueries'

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
  const [isEdited, setIsEdited] = useState(false)
  const { data: along } = useQuery({ ...mapAlongQueries.saved(id), enabled: isEdited })
  const { kind, fixes: recorded, track, readFrom, startedAt, startMoved } = item
  const recordedAt = Date.parse(startedAt) - startMoved * 1000
  const corrections = useActivityCorrections(item)
  const { all } = corrections
  const read = useMemo(() => {
    const fixes = recorded && along ? withAlong(recorded, along) : recorded
    const saved = { fixes, track, readFrom, startMoved }
    return activityRead(saved, all) ?? activityRead(saved, all.slice(0, -1))
  }, [recorded, along, track, readFrom, startMoved, all])
  const way = useMemo(() => read && { ...read, kind, recordedAt }, [read, kind, recordedAt])
  const editing = useActivityEditing(way, corrections, { isOpen: isEdited, turn: setIsEdited })
  useUiLayer(editing.isOpen, editing.close)
  return { item, way, editing }
}
