import { useEffect, useState } from 'react'
import { LookKeyboard } from '@/frontend/services/look/LookKeyboard'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiKeyboard(): boolean {
  const [isUp, setIsUp] = useState(false)

  useEffect(() => {
    const seen = window.visualViewport
    if (!seen) return
    const keyboard = new LookKeyboard()
    const read = (): void => {
      keyboard.hasClosed(LookKeyboard.seenIn(seen))
      setIsUp(keyboard.isOpen)
    }
    read()
    seen.addEventListener('resize', read)
    return () => seen.removeEventListener('resize', read)
  }, [])

  return isUp
}
