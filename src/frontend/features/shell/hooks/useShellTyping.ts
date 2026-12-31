import { useEffect, useState } from 'react'
import { UI_NEXT_FIELD_MS } from '@/frontend/config/ui/ui'
import { isTextField } from '@/frontend/features/shell/services/shellFocus'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useShellTyping(): boolean {
  const [isTyping, setIsTyping] = useState(false)
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    const check = (): void => setIsTyping(isTextField(document.activeElement))
    const checkSoon = (): void => void window.setTimeout(check, UI_NEXT_FIELD_MS)
    document.addEventListener('focusin', check)
    document.addEventListener('focusout', checkSoon)
    return () => {
      document.removeEventListener('focusin', check)
      document.removeEventListener('focusout', checkSoon)
    }
  }, [])
  return isTyping
}
