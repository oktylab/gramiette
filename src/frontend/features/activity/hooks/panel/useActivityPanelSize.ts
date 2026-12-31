import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { ACTIVITY_PANEL, type ActivityPanelSize } from '@/frontend/features/activity/config/activityPanel'
import { heightsIn, type ActivityPanelHeights } from '@/frontend/features/activity/utils/view/activityPanelStops'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityPanelMeasured {
  page: RefObject<HTMLDivElement | null>
  panel: RefObject<HTMLElement | null>
  bottom: RefObject<HTMLDivElement | null>
  heights: ActivityPanelHeights
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityPanelSize(size: ActivityPanelSize): ActivityPanelMeasured {
  const page = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState(844)
  const [half, setHalf] = useState(0)
  const [down, setDown] = useState(0)

  useLayoutEffect(() => {
    const whole = page.current
    if (!whole) return
    const measure = (): void => {
      if (whole.clientHeight) setScreen(whole.clientHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(whole)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const [top, foot] = [panel.current, bottom.current]
    if (!top || !foot) return
    const { handlePx } = ACTIVITY_PANEL
    const seen = [...top.querySelectorAll<HTMLElement>('[data-seen]')]
    const measure = (): void => {
      if (!top.getClientRects().length) return
      const ends = seen.map((element) => element.offsetTop + element.offsetHeight)
      setHalf(Math.max(0, ...ends) + foot.offsetHeight)
      setDown((size === 'ready' ? handlePx : (ends[0] ?? handlePx)) + foot.offsetHeight)
    }
    if (!half) measure()
    const observer = new ResizeObserver(measure)
    for (const element of [foot, ...seen]) observer.observe(element)
    return () => observer.disconnect()
  })

  return { page, panel, bottom, heights: heightsIn(screen, size, { half, down }) }
}
