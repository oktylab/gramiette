import type { z } from 'zod'
import type { EndpointSpec, Read } from '@/core/endpoint'
import type { Scope } from '@/core/Scope'
import type { ProfileService } from '@/services/profile/ProfileService'

export interface Caller {
  scope: Scope
  user: Awaited<ReturnType<ProfileService['get']>>
}

type Answered<A extends EndpointSpec['answer']> = A extends z.ZodType ? z.input<A> : Response

export type Handlers<G extends Record<string, EndpointSpec>> = {
  [K in keyof G]: (request: Read<G[K]> & Caller) => Promise<Answered<G[K]['answer']>>
}

export interface RouteGroup {
  endpoints: Record<string, EndpointSpec>
  handlers: Partial<Record<string, (request: never) => Promise<unknown>>>
}

export function routes<G extends Record<string, EndpointSpec>>(
  endpoints: G,
  handlers: Handlers<NoInfer<G>>,
): RouteGroup {
  return { endpoints, handlers }
}
