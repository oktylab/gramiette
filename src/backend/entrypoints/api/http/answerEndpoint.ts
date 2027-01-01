import type { ErrorCode } from '@/shared/enums/errors'
import type { EndpointSpec } from '@/shared/core/endpoint'
import { FileInput } from '@/shared/schemas/profile/fields'
import { AppError } from '@/shared/core/errors'
import type { LogCrossing } from '@/shared/core/LogCrossing'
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
export interface Asked {
  request: Request
  params: Record<string, string>
  crossing: LogCrossing
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function answerEndpoint(
  endpoint: EndpointSpec,
  handler: Handler,
  { request, params, crossing }: Asked,
): Promise<Response> {
  crossing.knows({ sent: { ...params, ...queryOf(request) } })
  const { scope, user } = await caller(crossing)
  const read = {
    scope,
    user,
    body:
      endpoint.body === FileInput ? await request.blob() : endpoint.body && (await readBody(request, endpoint.body)),
    params: endpoint.params && readOr(endpoint.paramsRefusal ?? 'not_found', endpoint.params, params),
    query: endpoint.query && readQuery(endpoint, endpoint.query, request),
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- routes() tied this handler to this endpoint
  const answer = await handler(read as never)
  crossing.knows({ ...(endpoint.body && { body: read.body }), gave: answer })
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
async function caller(crossing: LogCrossing): Promise<Caller> {
  const scope = await openDatabase.scope(crossing)
  return { scope, user: await scope.use(ProfileService).get() }
}
