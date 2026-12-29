import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { NONE } from './useDrawing.const'

// The room a drawing really has: large text above it leaves less.
export function useDrawing(): [ref: RefObject<HTMLDivElement | null>, room: typeof NONE] {
  const ref = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(NONE)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = (): void => setRoom({ width: element.clientWidth, height: element.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, room]
}
