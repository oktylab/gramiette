import type { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { type AnswerState, useAnswerAt } from './useAnswerAt'

// `null` asks nothing: the screen does not know yet what it needs.
export function useAnswer<E extends EndpointSpec>(
  endpoint: E,
  sent: Sent<E> | null,
): AnswerState<z.output<E['answer']>> {
  const state = useAnswerAt(sent && pathTo(endpoint, sent))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return state as AnswerState<z.output<E['answer']>>
}
