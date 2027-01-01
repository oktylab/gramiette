import ts from 'typescript'
import { exists, lineOf, list, nodesOf, parse, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Pairs: a contract with endpoints and the route file of the same name come together',
  'One question: a handler asks one service at most, and decides nothing (no if, no loop)',
  'One shape: a contract declares no interface, its types are inferred from its schemas',
  'Sent: the body of an endpoint is a schema whose name ends in Input',
  'Schemas only: a file of a schemas folder holds schemas, their types by the same name and, at the end, the endpoints',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const DAYS = 'src/shared/schemas/diary/days.ts'

const ROUTE = 'src/backend/entrypoints/api/routes/diary/days.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { [DAYS]: "export const days = { get: endpoint({ path: '/api/v1/days' }) }\n" },
  {
    [DAYS]: '',
    [ROUTE]:
      'export default routes(days, {\n  get: ({ scope }) => scope.use(DayService).get(scope.use(FoodService).id),\n})\n',
  },
  { [DAYS]: 'export type Day = { note: string }\n' },
  { [DAYS]: 'export const days = { save: endpoint({ body: z.object({}) }) }\n', [ROUTE]: '' },
  { [DAYS]: 'export const MOST = 3\n' },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ENGINE = 'src/backend/entrypoints/worker/Engine.ts'

const MAKES_FIELDS = /\/schemas\/profile\/fields\.ts$/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const DECIDES = new Set([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.ConditionalExpression,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.SwitchStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.TryStatement,
])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const contracts = list(root, 'src/shared/schemas/**/*.ts')
  return [
    ...contracts.filter((file) => /\bendpoint\(\{/.test(read(root, file))).flatMap((file) => unanswered(root, file)),
    ...list(root, 'src/backend/entrypoints/api/routes/**/*.ts').flatMap((file) => handlerProblems(root, file)),
    ...contracts.flatMap((file) => [...writtenByHand(root, file), ...sent(root, file)]),
    ...list(root, 'src/**/schemas/**/*.ts').flatMap((file) => strangers(root, file)),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unanswered(root: string, file: string): string[] {
  const route = file.replace('src/shared/schemas/', 'src/backend/entrypoints/api/routes/')
  const isOfEngine =
    exists(root, ENGINE) && read(root, ENGINE).includes(`'@/${file.slice('src/'.length, -'.ts'.length)}'`)
  return exists(root, route) || isOfEngine ? [] : [`${file}: nothing answers it: write ${route}`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function handlerProblems(root: string, file: string): string[] {
  const contract = file.replace('src/backend/entrypoints/api/routes/', 'src/shared/schemas/')
  const source = parse(root, file)
  const handlers = nodesOf(source).filter(
    (node): node is ts.PropertyAssignment =>
      ts.isPropertyAssignment(node) && ts.isCallExpression(node.parent.parent) && ts.isFunctionLike(node.initializer),
  )
  return [
    ...(exists(root, contract) ? [] : [`${file}: there is no ${contract}: name both after the resource`]),
    ...handlers.flatMap((one) => {
      const at = `${file}:${lineOf(source, one)}`
      const asked = one.getText().match(/\bscope\.use\(/g)?.length ?? 0
      return [
        ...(asked <= 1 ? [] : [`${at}: ${one.name.getText()} asks ${asked} services: let one service answer it`]),
        ...(nodesOf(one).some(({ kind }) => DECIDES.has(kind))
          ? [`${at}: ${one.name.getText()} decides something: let the service do it`]
          : []),
      ]
    }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function writtenByHand(root: string, file: string): string[] {
  const source = parse(root, file)
  const nodes = nodesOf(source)
  return [
    ...nodes.filter(ts.isInterfaceDeclaration),
    ...nodes.filter(ts.isTypeAliasDeclaration).filter(({ type }) => ts.isTypeLiteralNode(type)),
  ].map((one) => `${file}:${lineOf(source, one)}: infer ${one.name.text} from its schema with z.infer`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sent(root: string, file: string): string[] {
  const source = parse(root, file)
  return nodesOf(source)
    .filter(ts.isPropertyAssignment)
    .filter((one) => one.name.getText() === 'body' && isPartOfEndpoint(one))
    .filter(({ initializer }) => !/^(\w*Input|z\.unknown\(\))$/.test(initializer.getText()))
    .map((one) => `${file}:${lineOf(source, one)}: what is sent has no name: give it a schema called …Input`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isPartOfEndpoint = ({ parent }: ts.PropertyAssignment): boolean =>
  ts.isCallExpression(parent.parent) && parent.parent.expression.getText() === 'endpoint'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function strangers(root: string, file: string): string[] {
  const source = parse(root, file)
  const { statements } = source
  return statements.flatMap((one, i) => {
    const at = `${file}:${lineOf(source, one)}`
    if (ts.isFunctionDeclaration(one) || ts.isClassDeclaration(one)) {
      return MAKES_FIELDS.test(file)
        ? []
        : [`${at}: ${one.name?.text ?? 'this'} is no schema: a function goes to calculations or utils`]
    }
    if (ts.isTypeAliasDeclaration(one)) {
      const from = /^z\.(?:infer|output|input)<typeof (\w+)>$/.exec(one.type.getText())?.[1]
      return !from || from === one.name.text ? [] : [`${at}: ${one.name.text} is read from ${from}: call both the same`]
    }
    if (!ts.isVariableStatement(one)) return []
    return one.declarationList.declarations.flatMap(({ name, initializer }) => {
      const value = initializer?.getText() ?? ''
      if (/\bendpoint\(/.test(value)) {
        return i === statements.length - 1
          ? []
          : [`${at}: ${name.getText()} is asked for last: put the endpoints below`]
      }
      const isSchema = /^[A-Z][a-zA-Z0-9]*$/.test(name.getText()) && /[a-z]/.test(name.getText())
      if (isSchema || MAKES_FIELDS.test(file)) return []
      return [`${at}: ${name.getText()} is no schema: a value goes to config, a list of words to src/shared/enums`]
    })
  })
}
