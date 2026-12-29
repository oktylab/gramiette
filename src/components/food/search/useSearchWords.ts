import { useState } from 'react'
import { useDebounced } from '@/page/app/useDebounced'
import { FEWEST_LETTERS, TYPING_MS } from './useSearchWords.const'

interface SearchWords {
  /** the field as it stands */
  q: string
  setQ: (text: string) => void
  /** the same without spaces around it */
  typed: string
  /** what is typed, a moment later: the words the results belong to */
  text: string
  /** the same, or empty while it is too short to search for */
  words: string
}

export function useSearchWords(initial: string): SearchWords {
  const [q, setQ] = useState(initial)
  const typed = q.trim()
  const settled = useDebounced(typed, TYPING_MS)
  // An emptied field counts at once.
  const text = typed ? settled : ''
  const words = Math.min(typed.length, text.length) >= FEWEST_LETTERS ? text : ''
  return { q, setQ, typed, text, words }
}
