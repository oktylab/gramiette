import { useEffect, useState } from 'react'
import { Keyboard } from '@/page/app/keyboard/Keyboard'

export function useKeyboard(): boolean {
  const [isUp, setUp] = useState(false)
  useEffect(() => {
    const seen = window.visualViewport
    if (!seen) return
    const keyboard = new Keyboard()
    const read = (): void => {
      keyboard.hasClosed(Keyboard.seenIn(seen))
      setUp(keyboard.isOpen)
    }
    read()
    seen.addEventListener('resize', read)
    return () => seen.removeEventListener('resize', read)
  }, [])
  return isUp
}
