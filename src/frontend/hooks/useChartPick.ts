import { type KeyboardEvent, type PointerEvent, type RefObject, useEffect, useState } from 'react'
import { useUiDrag } from '@/frontend/hooks/ui/useUiDrag'
import type { ChartGeometry } from '@/frontend/utils/charts/chartGeometry'
import { chartNearest } from '@/frontend/utils/charts/chartNearest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartPicked {
  plot: RefObject<HTMLElement | null>
  g: ChartGeometry
  count: number
  isKnown: (i: number) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartPick {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useChartPick({ plot, g, count, isKnown }: ChartPicked): ChartPick {
  const [at, setAt] = useState<number | null>(null)
  const held = at !== null && at < count ? at : null

  useEffect(() => {
    if (held === null) return
    const away = ({ target }: Event): void => {
      if (!(target instanceof Node && plot.current?.contains(target))) setAt(null)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [held, plot])

  function point(event: PointerEvent<HTMLElement>): void {
    const i = chartNearest(event.clientX - event.currentTarget.getBoundingClientRect().left, count, g.x, isKnown)
    if (i >= 0) setAt(i)
  }

  const along = useUiDrag(point)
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
      onPointerMove: (event) => (event.pointerType === 'mouse' ? point(event) : along.onPointerMove(event)),
      onPointerLeave: ({ pointerType }) => {
        if (pointerType === 'mouse') setAt(null)
      },
    },
  }
}
