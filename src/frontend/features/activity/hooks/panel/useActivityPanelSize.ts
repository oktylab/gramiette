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
  ground: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityPanelSize(size: ActivityPanelSize): ActivityPanelMeasured {
  const page = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState(844)
  const [whole, setWhole] = useState(0)
  const [half, setHalf] = useState(0)
  const [down, setDown] = useState(0)
  const [log, setLog] = useState(0)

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
    const last = top.querySelector<HTMLElement>('[data-panel-body] > :last-child') ?? top
    const endOf = (element: HTMLElement): number => element.offsetTop + element.offsetHeight
    const measure = (): void => {
      if (!top.getClientRects().length || top.querySelector('[data-folds]')) return
      setLog(Number.parseFloat(getComputedStyle(foot).getPropertyValue('--log')) || 0)
      const ends = seen.map(endOf)
      setWhole(endOf(last) + foot.offsetHeight)
      setHalf(Math.max(0, ...ends) + foot.offsetHeight)
      setDown((size === 'ready' ? handlePx : (ends[0] ?? handlePx)) + foot.offsetHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const element of [foot, last, ...seen]) observer.observe(element, { box: 'border-box' })
    return () => observer.disconnect()
  })

  return { page, panel, bottom, heights: heightsIn(screen, size, { whole, half, down }), ground: screen - log }
}
