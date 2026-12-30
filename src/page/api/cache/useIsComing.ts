import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { useAnswerAt } from './useAnswerAt'

export function useIsComing<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): boolean {
  const { data, error } = useAnswerAt(sent && pathTo(endpoint, sent))
  return sent !== null && data === undefined && !error
}
