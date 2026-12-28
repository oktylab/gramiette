// The internet of a test. `network` says which addresses answer and with what (recorded answers are in
// ./answers); anything else a test asks for fails it. tests/setup.ts puts the silence back after each test.
import { readFileSync } from 'node:fs'

/** One request as it left: `body` is the text that was sent. */
export type Asked = { url: string; headers: Headers; body: string | null }

/** What an address answers: a body (an object goes out as JSON), a refusal, no connection, or what a function says. */
export type Answer =
  | { status?: number; body?: unknown; type?: string }
  | 'offline'
  | ((asked: Asked, init?: RequestInit) => Response | Promise<Response>)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/** An answer a real service gave once, from ./answers. */
export const recorded = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`./answers/${file}`, import.meta.url), 'utf8'))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

const unanswered: string[] = []

/** Cuts every connection, and returns what was asked since the last time and nobody answered. */
export function silence(): string[] {
  globalThis.fetch = async (input) => {
    const { url } = whatWasAsked(input)
    unanswered.push(url)
    throw new TypeError(`no stub answers ${url}`)
  }
  return unanswered.splice(0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/**
 * `answers`: a part of an address and what it answers; the first part that fits counts. A list is answered
 * one after the other, its last answer again and again. Returns everything that is asked, in order.
 */
export function network(answers: Record<string, Answer | Answer[]>): Asked[] {
  silence()
  const nobody = globalThis.fetch
  const all: Asked[] = []
  const left = Object.entries(answers).map(([part, a]) => ({ part, list: Array.isArray(a) ? [...a] : [a] }))
  globalThis.fetch = async (input, init) => {
    const asked = whatWasAsked(input, init)
    const list = left.find(({ part }) => asked.url.includes(part))?.list
    if (!list) return nobody(input, init)
    all.push(asked)
    init?.signal?.throwIfAborted()
    const answer = (list.length > 1 ? list.shift() : list[0]) ?? {}
    if (answer === 'offline') throw new TypeError('fetch failed')
    return typeof answer === 'function' ? answer(asked, init) : response(answer)
  }
  return all
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

function whatWasAsked(input: RequestInfo | URL, init?: RequestInit): Asked {
  const request = input instanceof Request ? input : null
  return {
    url: request?.url ?? String(input),
    headers: new Headers(request?.headers ?? init?.headers),
    body: init?.body ? String(init.body) : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

function response({ status = 200, body = {}, type }: { status?: number; body?: unknown; type?: string }): Response {
  const page = typeof body === 'string'
  return new Response(page ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': type ?? (page ? 'text/html' : 'application/json') },
  })
}
