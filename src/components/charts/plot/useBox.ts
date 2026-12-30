import { type RefObject, useLayoutEffect, useRef, useState } from 'react'

const SMALL_REM = 0.875

const ROOT_PX = 16

const MOST_PX = 20

interface Box {
  width: number
  font: number
}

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
