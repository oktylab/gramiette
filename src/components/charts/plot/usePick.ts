import { type KeyboardEvent, type PointerEvent, type RefObject, useEffect, useState } from 'react'
import { useAlong } from '@/page/gestures/useAlong'
import type { Geometry } from './geometry'
import { nearest } from './nearest'

interface Plotted {
  plot: RefObject<HTMLElement | null>
  g: Geometry
  count: number
  /** whether a place has something to say */
  isKnown: (i: number) => boolean
}

interface Pick {
  /** the place that is read, or null */
  held: number | null
  handlers: {
    onKeyDown: (event: KeyboardEvent) => void
    onPointerDown: (event: PointerEvent<HTMLElement>) => void
    onPointerMove: (event: PointerEvent<HTMLElement>) => void
    onPointerUp: (event: PointerEvent<HTMLElement>) => void
    onPointerCancel: () => void
    onPointerLeave: (event: PointerEvent) => void
  }
}

// Which place is read: it follows the finger, the mouse or the arrow keys.
export function usePick({ plot, g, count, isKnown }: Plotted): Pick {
  const [at, setAt] = useState<number | null>(null)
  const held = at !== null && at < count ? at : null

  // After a tap it stays until the next tap somewhere else.
  useEffect(() => {
    if (held === null) return
    const away = ({ target }: Event): void => {
      if (!(target instanceof Node && plot.current?.contains(target))) setAt(null)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [held, plot])

  function point(event: PointerEvent<HTMLElement>): void {
    const i = nearest(event.clientX - event.currentTarget.getBoundingClientRect().left, count, g.x, isKnown)
    if (i >= 0) setAt(i)
  }

  const along = useAlong(point)
  function step(event: KeyboardEvent): void {
    if (event.key === 'Escape' && held !== null) return setAt(null)
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const known = Array.from({ length: count }, (_, i) => i).filter(isKnown)
    const next =
      event.key === 'ArrowRight'
        ? known.find((i) => held === null || i > held)
        : known.findLast((i) => held === null || i < held)
    if (next !== undefined) setAt(next)
  }

  return {
    held,
    handlers: {
      onKeyDown: step,
      ...along,
      // a mouse reads without a button held down
      onPointerMove: (event) => (event.pointerType === 'mouse' ? point(event) : along.onPointerMove(event)),
      onPointerLeave: ({ pointerType }) => {
        if (pointerType === 'mouse') setAt(null)
      },
    },
  }
}
