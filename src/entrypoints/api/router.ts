import { AppError } from '@/core/errors'
import { GROUPS } from '@/entrypoints/api/routes.gen'
import { answerEndpoint } from './answerEndpoint'
import { refusal } from './http'

type Answer = (request: Request, params: Record<string, string>) => Promise<Response>

interface Route {
  pattern: RegExp
  /** of its placeholders, in their order */
  names: string[]
  byMethod: Partial<Record<string, Answer>>
}

const PLACEHOLDER = /^\[(.+)\]$/

// A fixed path wins over one with a placeholder: /foods/recent before /foods/[id].
const routes = allRoutes().sort((a, b) => a.names.length - b.names.length)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function answerRequest(request: Request): Promise<Response> {
  try {
    const { pathname } = new URL(request.url)
    const route = routes.find(({ pattern }) => pattern.test(pathname))
    if (!route) throw new AppError('not_found', 'No such route')
    const answer = route.byMethod[request.method]
    if (!answer) throw new AppError('method_not_allowed', 'Method not allowed')
    const [, ...values] = route.pattern.exec(pathname) ?? []
    const params = Object.fromEntries(route.names.map((name, i) => [name, decodeURIComponent(values[i] ?? '')]))
    return await answer(request, params)
  } catch (error) {
    return refusal(error)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function allRoutes(): Route[] {
  const byPath = new Map<string, Route['byMethod']>()
  for (const { endpoints, handlers } of GROUPS)
    for (const [name, endpoint] of Object.entries(endpoints)) {
      const handler = handlers[name]
      if (!handler) throw new Error(`nothing answers ${endpoint.method} ${endpoint.path}`)
      const byMethod = byPath.get(endpoint.path) ?? {}
      byMethod[endpoint.method] = (request, params) => answerEndpoint(endpoint, handler, request, params)
      byPath.set(endpoint.path, byMethod)
    }
  return [...byPath].map(([path, byMethod]) => ({ ...readPath(path), byMethod }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readPath(path: string): Pick<Route, 'pattern' | 'names'> {
  const parts = path.split('/').map((part) => ({ part, name: PLACEHOLDER.exec(part)?.[1] }))
  const source = parts.map(({ part, name }) => (name ? '([^/]+)' : part)).join('/')
  return { pattern: new RegExp(`^${source}/?$`), names: parts.flatMap(({ name }) => name ?? []) }
}
