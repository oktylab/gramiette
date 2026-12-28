import { useEffect, useState } from 'react'
import { isTextField } from '@/page/app/textField'

// The next field has the focus by then.
const NEXT_FIELD_MS = 60

// Whether a text field of a touch screen has the focus, so that the keyboard is there or on its way.
export function useTyping(): boolean {
  const [isTyping, setIsTyping] = useState(false)
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    const check = (): void => setIsTyping(isTextField(document.activeElement))
    const checkSoon = (): void => void window.setTimeout(check, NEXT_FIELD_MS)
    document.addEventListener('focusin', check)
    document.addEventListener('focusout', checkSoon)
    return () => {
      document.removeEventListener('focusin', check)
      document.removeEventListener('focusout', checkSoon)
    }
  }, [])
  return isTyping
}
