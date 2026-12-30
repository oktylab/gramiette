import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { useWide } from '@/page/app/useWide'
import { PanelMotion } from './PanelMotion'

interface MovedPanel {
  page: RefObject<HTMLElement | null>
  panel: RefObject<HTMLElement | null>
  isUp: boolean
  onUp: ((isUp: boolean) => void) | undefined
  /** its two heights, in px */
  high: number
  low: number
}

// A finger pulls the panel up and down, but for a wide screen, where it stands beside the picture.
export function usePanelMotion({ page, panel, isUp, onUp, high, low }: MovedPanel): void {
  const isWide = useWide()
  const motion = useRef<PanelMotion | null>(null)
  const latest = useRef(onUp)
  const placed = useRef(false)

  useEffect(() => {
    latest.current = onUp
    if (motion.current) motion.current.canPull = !!onUp
  })
  useLayoutEffect(() => {
    if (!page.current || !panel.current || isWide) return
    motion.current = new PanelMotion(page.current, panel.current, (up) => latest.current?.(up))
    const unfollow = motion.current.follow()
    return () => {
      unfollow()
      motion.current = null
      // when the page is shown again it stands there at once
      placed.current = false
    }
  }, [page, panel, isWide])
  useLayoutEffect(() => {
    motion.current?.place(isUp, high - low, !placed.current)
    // until it knows its height there is nothing to glide from
    placed.current = low > 0
  }, [isUp, high, low, isWide])
}
