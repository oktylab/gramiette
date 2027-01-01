import ts from 'typescript'
import { placeOf } from './names'
import { list, nodesOf, parse, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

export const rules = ['Own question: a test of a service asks an endpoint this service answers']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'src/backend/entrypoints/api/routes/diary/days.ts':
      'export default routes(days, {\n  get: ({ scope }) => scope.use(DayService).get(),\n})\n',
    'tests/backend/services/diary/DayService.test.ts': 'app.ask(foods.get)\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const answered = Map.groupBy(
    list(root, 'src/backend/entrypoints/api/routes/**/*.ts').flatMap((file) => answersIn(parse(root, file))),
    ({ service }) => service,
  )
  return list(root, 'tests/backend/services/**/*.test.ts').flatMap((file) => {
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
