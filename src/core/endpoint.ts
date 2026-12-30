import type { z } from 'zod'
import type { ErrorCode } from './errors'

type Part = 'params' | 'query' | 'body'

export interface EndpointSpec {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path: `/api/v1/${string}`
  params?: z.ZodObject
  paramsRefusal?: ErrorCode
  query?: z.ZodType
  queryRefusal?: ErrorCode
  fieldRefusals?: Partial<Record<string, ErrorCode>>
  body?: z.ZodType
  answer: z.ZodType | 'file'
  status?: 200 | 201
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
