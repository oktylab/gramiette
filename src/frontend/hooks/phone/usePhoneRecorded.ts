import { useEffect, useSyncExternalStore } from 'react'
import { type RecorderRecorded, recorder } from '@/frontend/services/recorder/Recorder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function usePhoneRecorded(id: string | null): RecorderRecorded {
  const recorded = useSyncExternalStore(recorder.subscribe, recorder.now, recorder.atStart)
  useEffect(() => {
    if (!id) return
    const read = (): void => {
      if (document.visibilityState === 'visible') void recorder.read(id)
    }
    read()
    const timer = setInterval(read, 1000)
    document.addEventListener('visibilitychange', read)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [id])
  return recorded
}
