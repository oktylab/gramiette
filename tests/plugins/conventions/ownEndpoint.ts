import ts from 'typescript'
import { placeOf } from './names'
import { list, nodesOf, parse, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A test of a service asks at least one endpoint which that service answers. Else it is a test of another one, under the
// wrong name. A service that no endpoint calls is seen through those that use it.
export function problems(root: string): string[] {
  const answered = Map.groupBy(
    list(root, 'src/entrypoints/api/*.ts').flatMap((file) => answersIn(parse(root, file))),
    ({ service }) => service,
  )
  return list(root, 'tests/services/**/*.test.ts').flatMap((file) => {
    const service = placeOf(file).split('/').at(-1) ?? ''
    const own = (answered.get(service) ?? []).map(({ endpoint }) => endpoint)
    const shared = list(root, `${file.slice(0, file.lastIndexOf('/'))}/${service}.it.ts`)
    const text = [file, ...shared].map((one) => read(root, one)).join('\n')
    if (!own.length || own.some((endpoint) => new RegExp(`\\b${endpoint}\\b`).test(text))) return []
    return [`${file}: asks nothing that ${service} answers (${own.join(', ')}): name it after the service it asks`]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `routes(days, { list: ({ scope }) => scope.use(DayService)… })`: DayService answers `days.list`.
function answersIn(source: ts.SourceFile): { service: string; endpoint: string }[] {
  return nodesOf(source)
    .filter(ts.isCallExpression)
    .filter((call) => call.expression.getText() === 'routes')
    .flatMap(({ arguments: [contract, handlers] }) => {
      if (!contract || !handlers || !ts.isObjectLiteralExpression(handlers)) return []
      return handlers.properties.flatMap((one) =>
        [...one.getText().matchAll(/\.use\((\w+)\)/g)].map(([, service = '']) => ({
          service,
          endpoint: `${contract.getText()}.${one.name?.getText() ?? ''}`,
        })),
      )
    })
}
