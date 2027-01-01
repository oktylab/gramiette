import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { UI_PLOT_FONT } from '@/frontend/config/ui/ui'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PlotBox {
  width: number
  font: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiSize(): [ref: RefObject<HTMLDivElement | null>, box: PlotBox] {
  const { smallRem, rootPx, mostPx } = UI_PLOT_FONT
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<PlotBox>({ width: 0, font: smallRem * rootPx })
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = (): void => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || rootPx
      const now = { width: element.clientWidth, font: Math.min(mostPx, smallRem * root) }
      setBox((before) => (before.width === now.width && before.font === now.font ? before : now))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [smallRem, rootPx, mostPx])
  return [ref, box]
}
