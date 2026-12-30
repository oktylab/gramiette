import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { useWide } from '@/page/app/useWide'
import type { PanelHeights, PanelStop } from './heights'
import { PanelMotion } from './PanelMotion'

interface MovedPanel {
  page: RefObject<HTMLElement | null>
  panel: RefObject<HTMLElement | null>
  heights: PanelHeights
  /** where it can stand, the highest first; with one of them it does not move */
  stops: PanelStop[]
  stop: PanelStop
  onStop: (stop: PanelStop) => void
}

// A finger pulls the panel up and down, but for a wide screen, where it stands beside the picture.
export function usePanelMotion({ page, panel, heights, stops, stop, onStop }: MovedPanel): void {
  const isWide = useWide()
  const motion = useRef<PanelMotion | null>(null)
  const latest = useRef(onStop)
  const placed = useRef(false)
  const { up, half } = heights
  const at = up - heights[stop]
  const ways = stops.map((one) => `${one}:${up - heights[one]}`).join()

  useEffect(() => {
    latest.current = onStop
  })
  useLayoutEffect(() => {
    if (!page.current || !panel.current || isWide) return
    motion.current = new PanelMotion(page.current, panel.current, (to) => latest.current(to))
    const unfollow = motion.current.follow()
    return () => {
      unfollow()
      motion.current = null
      // when the page is shown again it stands there at once
      placed.current = false
    }
  }, [page, panel, isWide])
  useLayoutEffect(() => {
    motion.current?.place(
      at,
      stops.map((one) => ({ stop: one, at: up - heights[one] })),
      !placed.current,
    )
    // until it knows its height there is nothing to glide from
    placed.current = half > 0
    // `ways` says all of the stops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, ways, isWide])
}
