import { useEffect } from 'react'
import { keepScreen } from '@/page/native/keepScreen'
import { recordingChoices } from '@/page/recording/choices'

export function useScreenOn(isGoing: boolean): void {
  useEffect(() => {
    if (!isGoing || !recordingChoices.get().keepsScreen) return
    keepScreen(true)
    return () => keepScreen(false)
  }, [isGoing])
}
