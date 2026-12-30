import type { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { useAnswerAt } from '@/page/api/cache/useAnswerAt'

export function useLater<E extends EndpointSpec>(endpoint: E, sent: Sent<E> | null): z.output<E['answer']> | undefined {
  const { data } = useAnswerAt(sent && pathTo(endpoint, sent))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return data as z.output<E['answer']> | undefined
}
