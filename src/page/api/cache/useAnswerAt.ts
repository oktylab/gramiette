import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { type Answer, answers } from './AnswerCache'

export function useAnswerAt(path: string | null): Answer {
  const read = useCallback(() => answers.get(path), [path])
  useEffect(() => (path === null ? undefined : answers.show(path)), [path])
  return useSyncExternalStore(answers.subscribe, read, read)
}
