import { type RefObject, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { TodayDayLine, type TodayWeekTold } from '@/frontend/features/today/services/TodayDayLine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayDayLine(
  box: RefObject<HTMLElement | null>,
  from: string,
  shown: number,
  told: TodayWeekTold,
): void {
  const line = useRef<TodayDayLine | null>(null)
  const start = useEffectEvent((element: HTMLElement) => new TodayDayLine(element, told))
  useLayoutEffect(() => {
    if (line.current) line.current.told = told
  })
  useLayoutEffect(() => {
    if (!box.current) return
    const own = start(box.current)
    line.current = own
    return () => {
      line.current = null
      own.stop()
    }
  }, [box, from])
  useLayoutEffect(() => line.current?.show(shown), [from, shown])
}
