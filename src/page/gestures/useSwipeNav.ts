import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { SideSwipe, type Turns } from './SideSwipe'

// Answers what leans it toward a neighbour while something else is rolled.
export function useSwipeNav(ref: RefObject<HTMLElement | null>, turns: Turns): (by: number) => void {
  const latest = useRef(turns)
  const swipe = useRef<SideSwipe | null>(null)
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
    const own = new SideSwipe(ref.current, latest.current)
    swipe.current = own
    return () => {
      swipe.current = null
      own.stop()
    }
  }, [ref])

  return (by) => swipe.current?.lean(by)
}
