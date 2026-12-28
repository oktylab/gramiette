import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { answers } from './answers'
import type { ApiError } from './ApiError'

export interface AnswerState<T> {
  data: T | undefined
  error: ApiError | null
  /** nothing to show yet, neither an answer nor an error */
  loading: boolean
  reload: () => Promise<void>
}

// `null` asks nothing: the screen does not know yet what it needs.
export function useAnswerAt(path: string | null): AnswerState<unknown> {
  const read = useCallback(() => answers.get(path), [path])
  const { data, error } = useSyncExternalStore(answers.subscribe, read, read)
  useEffect(() => (path === null ? undefined : answers.show(path)), [path])
  const reload = useCallback(() => (path === null ? Promise.resolve() : answers.reload(path)), [path])
  return { data, error, loading: path !== null && data === undefined && !error, reload }
}
