import { useEffect, useState } from 'react'

const PAUSE_MS = 250

// What was typed, once the fingers rest.
export function useSettled(typed: string): string {
  const [settled, setSettled] = useState('')
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(typed.trim()), PAUSE_MS)
    return () => window.clearTimeout(id)
  }, [typed])
  return settled
}
