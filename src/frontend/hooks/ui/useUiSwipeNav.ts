import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { GestureSideSwipe, type GestureTurns } from '@/frontend/services/gestures/GestureSideSwipe'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiSwipeNav(ref: RefObject<HTMLElement | null>, turns: GestureTurns): (by: number) => void {
  const latest = useRef(turns)
  const swipe = useRef<GestureSideSwipe | null>(null)
  const shown = turns.beside?.shown ?? ''
  const was = useRef(shown)

  useLayoutEffect(() => {
    if (shown === was.current) return
    swipe.current?.swapped(shown > was.current ? 1 : -1)
    was.current = shown
  }, [shown])

  useEffect(() => {
    latest.current = turns
    if (swipe.current) swipe.current.turns = turns
  })

  useEffect(() => {
    if (!ref.current) return
    const own = new GestureSideSwipe(ref.current, latest.current)
    swipe.current = own
    return () => {
      swipe.current = null
      own.stop()
    }
  }, [ref])

  return (by) => swipe.current?.lean(by)
}
