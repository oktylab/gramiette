import { useEffect, useState } from 'react'
import { SECOND_MS } from '@/domain/days'

// The time, second by second while something goes on.
export function useNow(isGoing: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!isGoing) return
    const tick = (): void => setNow(Date.now())
    tick()
    const timer = setInterval(tick, SECOND_MS)
    return () => clearInterval(timer)
  }, [isGoing])
  return now
}
