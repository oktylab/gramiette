import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { DayLine, type Told } from './DayLine'

// `from` is the day the line counts from: another one makes another line.
export function useDayLine(box: RefObject<HTMLElement | null>, from: string, shown: number, told: Told): void {
  const latest = useRef(told)
  const line = useRef<DayLine | null>(null)

  useLayoutEffect(() => {
    latest.current = told
    if (line.current) line.current.told = told
  })

  useLayoutEffect(() => {
    if (!box.current) return
    const own = new DayLine(box.current, latest.current)
    line.current = own
    return () => {
      line.current = null
      own.stop()
    }
  }, [box, from])

  useLayoutEffect(() => line.current?.show(shown), [from, shown])

  // the days that came with this drawing have no size yet
  useEffect(() => line.current?.paint())
}
