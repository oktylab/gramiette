import { type RefObject, useLayoutEffect, useRef, useState } from 'react'

interface Box {
  /** 0 until it was measured */
  width: number
  /** the size of the small text: it follows the text size of the person, up to a point */
  font: number
}

const SMALL_REM = 0.875
const ROOT_PX = 16
const MOST_PX = 20

// The room a chart has, in real px, so that its words keep their size.
export function useBox(): [ref: RefObject<HTMLDivElement | null>, box: Box] {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box>({ width: 0, font: SMALL_REM * ROOT_PX })
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = (): void => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || ROOT_PX
      const now = { width: element.clientWidth, font: Math.min(MOST_PX, SMALL_REM * root) }
      setBox((before) => (before.width === now.width && before.font === now.font ? before : now))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, box]
}
