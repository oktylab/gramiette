import { type RefObject, useLayoutEffect, useState } from 'react'

// How high the panel has to be for everything marked `data-seen` to stand over the foot. Usually less than its
// own height; more with large text, or where two things do not fit side by side.
export function useNeeded(panel: RefObject<HTMLElement | null>, foot: RefObject<HTMLElement | null>): number {
  const [needed, setNeeded] = useState(0)
  // each time, because what is marked comes and goes with what the panel shows
  useLayoutEffect(() => {
    const [top, bottom] = [panel.current, foot.current]
    if (!top || !bottom) return
    const seen = [...top.querySelectorAll<HTMLElement>('[data-seen]')]
    const measure = (): void => {
      const lowest = Math.max(0, ...seen.map((element) => element.offsetTop + element.offsetHeight))
      setNeeded(lowest && lowest + bottom.offsetHeight)
    }
    const observer = new ResizeObserver(measure)
    for (const element of [bottom, ...seen]) observer.observe(element)
    return () => observer.disconnect()
  })
  return needed
}
