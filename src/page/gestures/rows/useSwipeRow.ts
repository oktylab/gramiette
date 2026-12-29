import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Side } from './rowSwipe'
import { type RowActions, SwipedRow } from './SwipedRow'

interface Swipe {
  outerRef: RefObject<HTMLDivElement | null>
  frontRef: RefObject<HTMLDivElement | null>
  openSide: Side | null
  act: SwipedRow['act']
  handlers: Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel', SwipedRow['down']>
}

export function useSwipeRow(actions: RowActions): Swipe {
  const outerRef = useRef<HTMLDivElement>(null)
  const frontRef = useRef<HTMLDivElement>(null)
  const [openSide, setOpenSide] = useState<Side | null>(null)
  const [row] = useState(() => new SwipedRow(setOpenSide))

  useEffect(() => {
    row.use(actions)
  })

  useLayoutEffect(() => {
    const outer = outerRef.current
    const front = frontRef.current
    return outer && front ? row.attach(outer, front) : undefined
  }, [row])

  // A tab that comes back shows no row left open. On the next frame, not inside the effect: the reset sets state.
  useEffect(() => {
    const id = requestAnimationFrame(row.reset)
    return () => cancelAnimationFrame(id)
  }, [row])

  const { down, move, up, act } = row
  const handlers = { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up }
  return { outerRef, frontRef, openSide, act, handlers }
}
