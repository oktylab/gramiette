'use client'
import type { ReactElement } from 'react'
import { SumBar } from './SumBar'
import { useKeyboard } from '@/components/ui/sheet/useKeyboard'
import { useSumText } from './useSumText'

// The number pad of a phone has no operators, so they lie on top of it while an amount is being typed, and go with it.
export function SumKeys(): ReactElement | null {
  const text = useSumText()
  const isKeyboardUp = useKeyboard()
  return text === null || !isKeyboardUp ? null : <SumBar text={text} />
}
