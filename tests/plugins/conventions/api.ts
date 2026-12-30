import ts from 'typescript'
import { exists, lineOf, list, nodesOf, parse, read } from './tree'

export const guide = 'docs/guides/api.md'

export const rules = [
  'Pairs: a contract with endpoints and the route file of the same name come together',
  'One question: a handler asks one service at most, and decides nothing (no if, no loop)',
  'Addresses: a path is /api/v1/ and words in lowercase joined by hyphens, an id in brackets',
  'One shape: a contract declares no interface, its types are inferred from its schemas',
]

const ADDRESS = /^\/api\/v1(\/([a-z0-9]+(-[a-z0-9]+)*|\[[a-zA-Z]+\]))+$/

const DECIDES = new Set([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.ConditionalExpression,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.TryStatement,
])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const contracts = list(root, 'src/contracts/*.ts')
  return [
    ...contracts.filter((file) => /\bendpoint\(\{/.test(read(root, file))).flatMap((file) => unanswered(root, file)),
    ...list(root, 'src/entrypoints/api/routes/*.ts').flatMap((file) => handlerProblems(root, file)),
    ...contracts.flatMap((file) => [...addressProblems(root, file), ...writtenByHand(root, file)]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unanswered(root: string, file: string): string[] {
  const route = file.replace('src/contracts/', 'src/entrypoints/api/routes/')
  return exists(root, route) ? [] : [`${file}: nothing answers it: write ${route}`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function handlerProblems(root: string, file: string): string[] {
  const contract = file.replace('src/entrypoints/api/routes/', 'src/contracts/')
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

const addressProblems = (root: string, file: string): string[] =>
  [...read(root, file).matchAll(/\bpath: '(\/[^']+)'/g)]
    .map(([, path = '']) => path)
    .filter((path) => !ADDRESS.test(path))
    .map((path) => `${file}: ${path} is no address: /api/v1/ and lowercase words joined by hyphens`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function writtenByHand(root: string, file: string): string[] {
  const source = parse(root, file)
  return nodesOf(source)
    .filter(ts.isInterfaceDeclaration)
    .map((one) => `${file}:${lineOf(source, one)}: infer ${one.name.text} from its schema with z.infer`)
}
