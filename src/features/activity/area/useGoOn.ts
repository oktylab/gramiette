import { useEffect } from 'react'
import { onConnectionChange } from '@/page/app/onConnectionChange'
import { offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { useDownloadWords } from './useDownloadWords'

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
