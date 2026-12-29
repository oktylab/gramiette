import { useEffect, useSyncExternalStore } from 'react'
import { SECOND_MS } from '@/domain/days'
import { type Recorded, recorder } from './Recorder'

// The places of an activity, asked for every second while the screen that shows them is open.
export function useRecorded(id: string | null): Recorded {
  const recorded = useSyncExternalStore(recorder.subscribe, recorder.now, recorder.atStart)
  useEffect(() => {
    if (!id) return
    const read = (): void => {
      if (document.visibilityState === 'visible') void recorder.read(id)
    }
    read()
    const timer = setInterval(read, SECOND_MS)
    document.addEventListener('visibilitychange', read)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [id])
  return recorded
}
