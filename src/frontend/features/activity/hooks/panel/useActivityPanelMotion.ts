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
  stops: ActivityPanelStop[]
  stop: ActivityPanelStop
  onStop: (stop: ActivityPanelStop) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityPanelMotion({ page, panel, heights, stops, stop, onStop }: ActivityPanelMoved): void {
  const isWide = useUiWide()
  const motion = useRef<ActivityPanelMotion | null>(null)
  const placed = useRef(false)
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
      placed.current = false
    }
  }, [page, panel, isWide])
  useLayoutEffect(() => {
    motion.current?.place(
      at,
      stops.map((one) => ({ stop: one, at: up - heights[one] })),
      !placed.current,
    )
    placed.current = half > 0
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the panel moves when its stops change, not when a height is measured again
  }, [at, ways, isWide])
}
