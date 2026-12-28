import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { SideSwipe, type Turns } from './SideSwipe'

export function useSwipeNav(ref: RefObject<HTMLElement | null>, turns: Turns): void {
  const latest = useRef(turns)
  const swipe = useRef<SideSwipe | null>(null)
  const shown = turns.beside?.shown

  useLayoutEffect(() => swipe.current?.swapped(), [shown])

  useEffect(() => {
    latest.current = turns
    if (swipe.current) swipe.current.turns = turns
  })

  useEffect(() => {
    if (!ref.current) return
    const own = new SideSwipe(ref.current, latest.current)
    swipe.current = own
    return () => {
      swipe.current = null
      own.stop()
    }
  }, [ref])
}
