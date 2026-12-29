// Which endpoints the tests ask, and what each refuses with. A whole run compares it with the contracts at its end.
import { appendFileSync, mkdirSync } from 'node:fs'
import { threadId } from 'node:worker_threads'
import type { EndpointSpec } from '@/core/endpoint'

export const ASKED = '.build/tests/asked'
const known = new Set<string>()

export function noteAsked({ method, path }: EndpointSpec, refusal = ''): void {
  const line = `${method} ${path} ${refusal}`.trimEnd()
  if (known.has(line)) return
  known.add(line)
  mkdirSync(ASKED, { recursive: true })
  appendFileSync(`${ASKED}/${process.pid}-${threadId}`, `${line}\n`)
}
