import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { ActivitySensorsOf } from '@/frontend/features/activity/schemas/activitySensors'
import type { ActivityRecorded } from '@/frontend/features/activity/utils/sensors/activitySensed'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { mapAlongQueries } from '@/frontend/queries/mapAlongQueries'
import { withAlong } from '@/shared/calculations/activity/line/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityRecorded({ id, fixes, headings, sensors }: ActivitySensorsOf): ActivityRecorded {
  const isSaved = !headings
  const { data: along } = useQuery({ ...mapAlongQueries.saved(id), enabled: isSaved && !fixes.line })
  const { data: saved } = useQuery({ ...activityQueries.headings(id), enabled: isSaved })
  return useMemo(() => {
    const pointed = headings ? headings() : saved?.item
    return {
      fixes: along ? withAlong(fixes, along) : fixes,
      isGrowing: !isSaved,
      sensors: sensors ?? [],
      headings: pointed?.t.length ? pointed : { t: fixes.t, degrees: fixes.heading ?? [] },
    }
  }, [fixes, headings, sensors, along, saved, isSaved])
}
