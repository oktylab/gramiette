import { type RefObject, useLayoutEffect, useState } from 'react'
import type { PanelSize } from './heights'
import { HANDLE } from './useNeeded.const'

interface Needed {
  half: number
  down: number
}

// How high the panel has to be for everything marked `data-seen` to stand over the foot. Usually less than its
// own height; more with large text, or where two things do not fit side by side.
export function useNeeded(
  panel: RefObject<HTMLElement | null>,
  foot: RefObject<HTMLElement | null>,
  size: PanelSize,
): Needed {
  const [half, setHalf] = useState(0)
  const [down, setDown] = useState(0)
  // each time, because what is marked comes and goes with what the panel shows
  useLayoutEffect(() => {
    const [top, bottom] = [panel.current, foot.current]
    if (!top || !bottom) return
    const seen = [...top.querySelectorAll<HTMLElement>('[data-seen]')]
    const measure = (): void => {
      // on a page that is hidden nothing has a height, and the last one stays
      if (!top.getClientRects().length) return
      const ends = seen.map((element) => element.offsetTop + element.offsetHeight)
      setHalf(Math.max(0, ...ends) + bottom.offsetHeight)
      // before a walk only its button is left, and else the first lines, which say what it is
      setDown((size === 'ready' ? HANDLE : (ends[0] ?? HANDLE)) + bottom.offsetHeight)
    }
    // before the first picture, or the panel would come up from nothing
    if (!half) measure()
    const observer = new ResizeObserver(measure)
    for (const element of [bottom, ...seen]) observer.observe(element)
    return () => observer.disconnect()
  })
  return { half, down }
}
