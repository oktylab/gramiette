'use client'
import { type ReactElement, useEffect, useState } from 'react'
import { useKeyboard } from '@/components/ui/sheet/useKeyboard'
import { focusedSumField } from './focusedSumField'
import { SumBar } from './SumBar'

const SETTLED_MS = 60

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SumKeys(): ReactElement | null {
  const text = useSumText()
  const isKeyboardUp = useKeyboard()
  return text === null || !isKeyboardUp ? null : <SumBar text={text} />
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useSumText(): string | null {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    const read = (): void => setText(focusedSumField()?.value ?? null)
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
