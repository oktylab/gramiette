import type { z } from 'zod'
import type { ErrorCode } from './errors'

type Part = 'params' | 'query' | 'body'

export interface EndpointSpec {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path: `/api/v1/${string}`
  params?: z.ZodObject
  /** what a path that does not fit answers, `not_found` when left out */
  paramsRefusal?: ErrorCode
  query?: z.ZodType
  /** what a query that does not fit answers, `invalid_input` when left out */
  queryRefusal?: ErrorCode
  /** a field of the query whose refusal has a code of its own */
  fieldRefusals?: Partial<Record<string, ErrorCode>>
  body?: z.ZodType
  /** with `file` the handler makes the whole response itself */
  answer: z.ZodType | 'file'
  /** 200 when left out */
  status?: 200 | 201
  /** what it may refuse with; `internal` goes without saying */
  errors: readonly ErrorCode[]
}

type PartsOf<E extends EndpointSpec> = { [K in Part]: E[K] extends z.ZodType ? K : never }[Part]

export type Sent<E extends EndpointSpec> = { [K in PartsOf<E>]: z.input<NonNullable<E[K]>> }
export type Read<E extends EndpointSpec> = { [K in PartsOf<E>]: z.output<NonNullable<E[K]>> }

export const endpoint = <const E extends EndpointSpec>(spec: E): E => spec

interface Parts {
  params?: Record<string, unknown>
  query?: Record<string, unknown>
}

export function pathTo(endpoint: EndpointSpec, { params = {}, query = {} }: Parts): string {
  const path = endpoint.path.replace(/\[(\w+)\]/g, (_, name: string) => encodeURIComponent(String(params[name])))
  const asked = Object.entries(query).flatMap(([name, value]) => (value === undefined ? [] : [[name, String(value)]]))
  return asked.length ? `${path}?${new URLSearchParams(asked)}` : path
}
