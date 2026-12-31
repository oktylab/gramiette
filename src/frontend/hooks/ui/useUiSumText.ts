import { useEffect, useState } from 'react'
import { UI_NEXT_FIELD_MS } from '@/frontend/config/ui/ui'
import { focusedSumField } from '@/frontend/services/ui/uiFocusedSumField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiSumText(): string | null {
  const [text, setText] = useState<string | null>(null)

  useEffect(() => {
    const read = (): void => setText(focusedSumField()?.value ?? null)
    let isPressed = false
    const readLater = (): void => {
      window.setTimeout(() => !isPressed && read(), UI_NEXT_FIELD_MS)
    }
    const press = (): void => {
      isPressed = true
    }
    const release = (): void => {
      isPressed = false
      readLater()
    }
    const enter = (): void => {
      if (!isPressed) read()
    }
    const listeners: [string, () => void][] = [
      ['focusin', enter],
      ['focusout', readLater],
      ['input', read],
      ['pointerdown', press],
      ['pointerup', release],
      ['pointercancel', release],
    ]
    listeners.forEach(([event, run]) => document.addEventListener(event, run, true))
    return () => listeners.forEach(([event, run]) => document.removeEventListener(event, run, true))
  }, [])

  return text
}
