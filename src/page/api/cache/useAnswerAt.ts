import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { Answer } from './AnswerCache'
import { answers } from './answers'

// `null` asks nothing: the screen does not know yet what it needs.
export function useAnswerAt(path: string | null): Answer {
  const read = useCallback(() => answers.get(path), [path])
  useEffect(() => (path === null ? undefined : answers.show(path)), [path])
  return useSyncExternalStore(answers.subscribe, read, read)
}
