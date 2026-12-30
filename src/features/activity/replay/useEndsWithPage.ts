import { useEffect } from 'react'
import { openThings } from '@/page/gestures/pages/openThings'
import type { Playing } from './Playing'

// Back is done with it first, and only then leaves the page. Nobody looks at it while the app lies in the background.
export function useEndsWithPage(playing: Playing | null, end: (none: null) => void): void {
  useEffect(() => {
    if (!playing) return
    const rest = (): void => {
      if (document.hidden) playing.pause()
    }
    document.addEventListener('visibilitychange', rest)
    const done = openThings.add(() => end(null))
    return () => {
      document.removeEventListener('visibilitychange', rest)
      playing.pause()
      done()
    }
  }, [playing, end])
}
