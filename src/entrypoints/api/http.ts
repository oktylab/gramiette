import { ZodError, type ZodType } from 'zod'
import { AppError } from '@/core/errors'
import { ProviderError } from '@/core/ProviderError'

const typeOf = (type: string): { 'content-type': string } => ({ 'content-type': `${type}; charset=utf-8` })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function json(answer: unknown, status = 200): Response {
  return new Response(JSON.stringify(answer), { status, headers: typeOf('application/json') })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function file(content: string, type: string, name: string): Response {
  const headers = { ...typeOf(type), 'content-disposition': `attachment; filename="${name}"` }
  return new Response(content, { headers })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whatever was thrown, as an answer. What nobody expected says nothing of itself but in the log.
export function refusal(error: unknown): Response {
  const known = asAppError(error)
  if (!known) {
    console.error(error)
    return json({ error: { code: 'internal', message: 'Something went wrong' } }, 500)
  }
  const { status, code, message, details } = known
  return json({ error: { code, message, details } }, status)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function asAppError(error: unknown): AppError | null {
  if (error instanceof AppError) return error
  if (error instanceof ProviderError) return new AppError(`provider_${error.kind}`, error.message)
  if (!(error instanceof ZodError)) return null
  const details = error.issues.map(({ path, message }) => ({ path: path.join('.'), message }))
  return new AppError('invalid_input', 'Invalid input', details)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function readBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const sent: unknown = await request.json().catch(() => {
    throw new AppError('invalid_json', 'Request body must be JSON')
  })
  return schema.parse(sent)
}

export const queryOf = (request: Request): Record<string, string> =>
  Object.fromEntries(new URL(request.url).searchParams)
