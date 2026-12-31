'use client'
import { useEffect, useEffectEvent } from 'react'
import { useActivityMapLooks } from '@/frontend/features/activity/hooks/map/useActivityMapLooks'
import { activityCalm } from '@/frontend/features/activity/services/activityCalm'
import { activityViewAhead } from '@/frontend/features/activity/utils/view/activityViewAhead'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMapAheadProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMapAhead(_props: ActivityMapAheadProps): null {
  const looks = useActivityMapLooks(false)
  const ahead = useEffectEvent(() => activityViewAhead(looks, window.innerHeight))
  useEffect(() => {
    let stop: (() => void) | undefined
    let unwatch: (() => void) | undefined
    const make = async (): Promise<void> => {
      const { mapHeld } = await import('@/frontend/services/map/canvas/MapHeld')
      unwatch ??= mapHeld.watchApp()
      if (recorderWhereabouts.now().place) mapHeld.makeAhead(ahead())
      await import('@/frontend/features/activity/components/saved/ActivitySavedView')
    }
    const begin = (): void => {
      stop?.()
      stop = document.hidden ? undefined : activityCalm(() => void make())
    }
    begin()
    document.addEventListener('visibilitychange', begin)
    return () => {
      stop?.()
      unwatch?.()
      document.removeEventListener('visibilitychange', begin)
    }
  }, [])
  return null
}
