import { use, useCallback, useDeferredValue, useEffect, useSyncExternalStore } from 'react'
import type { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { answers } from '@/page/api/cache/AnswerCache'

export function useData<E extends EndpointSpec>(endpoint: E, sent: Sent<E>): z.output<E['answer']>

export function useData<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): z.output<E['answer']> | undefined

export function useData<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): z.output<E['answer']> | undefined {
  const path = useDeferredValue(sent && pathTo(endpoint, sent))
  const read = useCallback(() => answers.get(path), [path])
  let answer = useSyncExternalStore(answers.subscribe, read, read)
  useEffect(() => (path === null ? undefined : answers.show(path)), [path])
  while (path !== null && answer.data === undefined && !answer.error) {
    use(answers.ask(path))
    answer = answers.get(path)
  }
  if (answer.data === undefined && answer.error) throw answer.error
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return answer.data as z.output<E['answer']> | undefined
}
