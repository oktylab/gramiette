import type { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { useAnswerAt } from './cache/useAnswerAt'

// For what may come a moment later and moves nothing by it. It tells neither that it waits nor what went wrong: what a card
// shows is asked for with `useData`, and the place around it takes care of both. `null` asks nothing.
export function useLater<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): z.output<E['answer']> | undefined {
  const { data } = useAnswerAt(sent && pathTo(endpoint, sent))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return data as z.output<E['answer']> | undefined
}
