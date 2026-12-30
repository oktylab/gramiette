import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { useAnswerAt } from './useAnswerAt'

// Whether an answer is still on its way, for what is only changed once all of it can be. `null` asks nothing.
export function useIsComing<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): boolean {
  const { data, error } = useAnswerAt(sent && pathTo(endpoint, sent))
  return sent !== null && data === undefined && !error
}
