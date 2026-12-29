import { useEffect, useState } from 'react'
import type { ActivityClock } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { secondsOn } from '@/rules/activity/clock'

// What the clock of an activity shows, second by second while it goes.
export function useSeconds(clock: ActivityClock): number {
  const [now, setNow] = useState(() => new Date())
  const isGoing = clock.goingSince !== null
  useEffect(() => {
    if (!isGoing) return
    const timer = setInterval(() => setNow(new Date()), SECOND_MS)
    return () => clearInterval(timer)
  }, [isGoing])
  return secondsOn(clock, now)
}
