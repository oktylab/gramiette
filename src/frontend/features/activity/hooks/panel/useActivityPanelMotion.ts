import { type RefObject, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { ActivityPanelMotion } from '@/frontend/features/activity/services/ActivityPanelMotion'
import type {
  ActivityPanelHeights,
  ActivityPanelStop,
} from '@/frontend/features/activity/utils/view/activityPanelStops'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityPanelMoved {
  page: RefObject<HTMLElement | null>
  panel: RefObject<HTMLElement | null>
  heights: ActivityPanelHeights
  ground: number
  stops: ActivityPanelStop[]
  stop: ActivityPanelStop
  onStop: (stop: ActivityPanelStop) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityPanelMotion(moved: ActivityPanelMoved): void {
  const { page, panel, heights, ground, stops, stop, onStop } = moved
  const isWide = useUiWide()
  const motion = useRef<ActivityPanelMotion | null>(null)
  const placedOn = useRef<number | null>(null)
  const settled = useEffectEvent(onStop)
  const { up, half } = heights
  const at = up - heights[stop]
  const ways = stops.map((one) => `${one}:${up - heights[one]}`).join()

  useLayoutEffect(() => {
    if (!page.current || !panel.current || isWide) return
    motion.current = new ActivityPanelMotion(page.current, panel.current, (to) => settled(to))
    const unfollow = motion.current.follow()
    return () => {
      unfollow()
      motion.current = null
      placedOn.current = null
    }
  }, [page, panel, isWide])
  useLayoutEffect(() => {
    motion.current?.place(
      { at, up, stops: stops.map((one) => ({ stop: one, at: up - heights[one] })) },
      placedOn.current !== ground,
    )
    placedOn.current = half > 0 ? ground : null
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the panel moves when its stops change, not when a height is measured again
  }, [at, up, ways, ground, isWide])
}
