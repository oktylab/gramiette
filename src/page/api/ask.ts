import type { z } from 'zod'
import { type EndpointSpec, pathTo, type Sent } from '@/core/endpoint'
import { answers } from './cache/answers'
import { isOutdatedBy, type Resource } from './dependsOn'
import { request } from './request'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function ask<E extends EndpointSpec>(
  endpoint: E,
  sent: Sent<E>,
  signal?: AbortSignal,
): Promise<z.output<E['answer']>> {
  const { body }: { body?: unknown } = sent
  const answer = await request(pathTo(endpoint, sent), { method: endpoint.method, body, signal })
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the tests check each answer against its contract
  return answer as z.output<E['answer']>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// After a change to this resource: its answers and those worked out from it are asked for again.
export function invalidate(changed: Resource): void {
  answers.outdate((path) => isOutdatedBy(changed, path))
}
