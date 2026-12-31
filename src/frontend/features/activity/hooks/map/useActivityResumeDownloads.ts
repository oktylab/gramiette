import { useEffect } from 'react'
import { eventOnConnectionChange } from '@/frontend/services/events/eventOnConnectionChange'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { useActivityDownloadWords } from './useActivityDownloadWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityResumeDownloads(): void {
  const words = useActivityDownloadWords()
  useEffect(() => {
    const goOn = (): void => {
      if (navigator.onLine) mapOffline.goOn(words)
    }
    goOn()
    return eventOnConnectionChange(goOn)
  }, [words])
}
