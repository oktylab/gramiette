import { useSyncExternalStore } from 'react'
import { isPlaceOff } from '@/frontend/features/activity/services/activityPlaceState'
import type { RecorderAllowed } from '@/frontend/services/recorder/recorderPlaces'
import { activitySteps } from '@/frontend/features/activity/services/ActivitySteps'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAsks {
  isPlaceOn: boolean
  steps: RecorderAllowed
  isMissing: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityAsks(): ActivityAsks {
  const isOff = useSyncExternalStore(recorderWhereabouts.subscribe, isPlaceOff, isPlaceOff)
  const steps = useSyncExternalStore(activitySteps.subscribe, activitySteps.now, activitySteps.now)
  return { isPlaceOn: !isOff, steps, isMissing: isOff || steps === 'no' || steps === 'unasked' }
}
