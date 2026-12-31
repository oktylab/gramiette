import type { ErrorCode } from '@/shared/enums/errors'
import type { EndpointSpec } from '@/shared/core/endpoint'
import { AppError } from '@/shared/core/errors'
import { ProfileService } from '@/backend/services/profile/ProfileService'
import { openDatabase } from './OpenDatabase'
import { json, queryOf, readBody } from './responses'
import type { Caller, RouteGroup } from './routeGroup'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Handler = NonNullable<RouteGroup['handlers'][string]>

type Schema = NonNullable<EndpointSpec['query']>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function answerEndpoint(
  endpoint: EndpointSpec,
  handler: Handler,
  request: Request,
  params: Record<string, string>,
): Promise<Response> {
  const { scope, user } = await caller()
  const read = {
    scope,
    user,
    body: endpoint.body && (await readBody(request, endpoint.body)),
    params: endpoint.params && readOr(endpoint.paramsRefusal ?? 'not_found', endpoint.params, params),
    query: endpoint.query && readQuery(endpoint, endpoint.query, request),
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- routes() tied this handler to this endpoint
  const answer = await handler(read as never)
  return answer instanceof Response ? answer : json(answer, endpoint.status)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readQuery(endpoint: EndpointSpec, schema: Schema, request: Request): unknown {
  const sent = queryOf(request)
  if (!endpoint.queryRefusal) return schema.parse(sent)
  return readOr(endpoint.queryRefusal, schema, sent, endpoint.fieldRefusals)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readOr(
  refusal: ErrorCode,
  schema: Schema,
  value: unknown,
  fieldRefusals: EndpointSpec['fieldRefusals'] = {},
): unknown {
  const read = schema.safeParse(value)
  if (read.success) return read.data
  const [issue] = read.error.issues
  const own = fieldRefusals[String(issue?.path[0])]
  throw new AppError(own ?? refusal, issue?.message ?? 'Invalid input')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function caller(): Promise<Caller> {
  const scope = await openDatabase.scope()
  return { scope, user: await scope.use(ProfileService).get() }
}
