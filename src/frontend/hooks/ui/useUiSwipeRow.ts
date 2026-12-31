import { type PointerEvent, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { GestureSide } from '@/frontend/utils/gestures/gestureRowSwipe'
import { type GestureRowActs, GestureSwipedRow } from '@/frontend/services/gestures/GestureSwipedRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Swipe {
  outerRef: RefObject<HTMLDivElement | null>
  frontRef: RefObject<HTMLDivElement | null>
  openSide: GestureSide | null
  act: (side: GestureSide) => void
  handlers: Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel', GestureSwipedRow['down']>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiSwipeRow(acts: GestureRowActs): Swipe {
  const outerRef = useRef<HTMLDivElement>(null)
  const frontRef = useRef<HTMLDivElement>(null)
  const [openSide, setOpenSide] = useState<GestureSide | null>(null)
  const row = useRef<GestureSwipedRow>(null)

  useLayoutEffect(() => {
    row.current ??= new GestureSwipedRow(setOpenSide)
    const outer = outerRef.current
    const front = frontRef.current
    return outer && front ? row.current.attach(outer, front) : undefined
  }, [])

  useEffect(() => {
    row.current?.use(acts)
  })

  useEffect(() => {
    const id = requestAnimationFrame(() => row.current?.reset())
    return () => cancelAnimationFrame(id)
  }, [])

  const up = (event: PointerEvent): void => row.current?.up(event)
  return {
    outerRef,
    frontRef,
    openSide,
    act: (side) => row.current?.act(side),
    handlers: {
      onPointerDown: (event) => row.current?.down(event),
      onPointerMove: (event) => row.current?.move(event),
      onPointerUp: up,
      onPointerCancel: up,
    },
  }
}
