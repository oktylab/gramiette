import { useEffect } from 'react'
import { onConnectionChange } from '@/page/app/onConnectionChange'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { useDownloadWords } from './useDownloadWords'

// A download that the phone or the network has cut off goes on as soon as a map is open and the network is there.
export function useGoOn(): void {
  const words = useDownloadWords()
  useEffect(() => {
    const goOn = (): void => {
      if (navigator.onLine) offlineMaps.goOn(words)
    }
    goOn()
    return onConnectionChange(goOn)
  }, [words])
}
