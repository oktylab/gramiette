import { useEffect, useState } from 'react'
import { focusedSumField } from './sumField'
import { SETTLED_MS } from './useSumText.const'

// What stands in the sum field that has the focus, or null when none has it.
export function useSumText(): string | null {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    const read = (): void => setText(focusedSumField()?.value ?? null)
    // Never while a button is being pressed: the page would move, and the press would miss it.
    let isPressed = false
    const readLater = (): void => {
      window.setTimeout(() => !isPressed && read(), SETTLED_MS)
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
