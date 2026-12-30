import { use, useCallback, useDeferredValue, useEffect, useSyncExternalStore } from 'react'
import type { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { answers } from './cache/answers'

// The answer, always there: until it is, the place around the component waits, and an error is told there too. Another
// question keeps the answer of the last one until its own has come.
// `null` asks nothing.
export function useData<E extends EndpointSpec>(endpoint: E, sent: Sent<E>): z.output<E['answer']>
export function useData<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): z.output<E['answer']> | undefined
export function useData<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): z.output<E['answer']> | undefined {
  const path = useDeferredValue(sent && pathTo(endpoint, sent))
  const read = useCallback(() => answers.get(path), [path])
  let answer = useSyncExternalStore(answers.subscribe, read, read)
  useEffect(() => (path === null ? undefined : answers.show(path)), [path])
  // Again and again: a component that asks for two things gets from `use` the end of the first one, when it is drawn anew
  // for that, also where it waits for the second.
  while (path !== null && answer.data === undefined && !answer.error) {
    use(answers.ask(path))
    answer = answers.get(path)
  }
  if (answer.data === undefined && answer.error) throw answer.error
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return answer.data as z.output<E['answer']> | undefined
}
