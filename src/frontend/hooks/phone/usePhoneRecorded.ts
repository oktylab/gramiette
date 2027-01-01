import { useEffect, useSyncExternalStore } from 'react'
import { type RecorderGoing, type RecorderRecorded, recorder } from '@/frontend/services/recorder/Recorder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function usePhoneRecorded({ id, startedAt }: RecorderGoing): RecorderRecorded {
  const recorded = useSyncExternalStore(recorder.subscribe, recorder.now, recorder.atStart)
  useEffect(() => {
    const read = (): void => {
      if (document.visibilityState === 'visible') void recorder.read({ id, startedAt })
    }
    read()
    const timer = setInterval(read, 1000)
    document.addEventListener('visibilitychange', read)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [id, startedAt])
  return recorded
}
