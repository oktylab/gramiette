import ts from 'typescript'
import { importedNames, isRead, lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'By hand: no expected value is made with code or constants of the app',
  'Can fail: no check passes whatever the app does',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'tests/shared/sum.test.ts': "import { MOST } from '@/shared/config/foods/limits'\n\nexpect(sum()).toBe(MOST)\n",
  },
  { 'tests/shared/sum.test.ts': 'expect(1).toBe(2)\n' },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const COMPARES =
  /^to(Be|Equal|StrictEqual|MatchObject|Contain|ContainEqual|HaveLength|HaveBeenCalledWith|Be(CloseTo|(Greater|Less)Than(OrEqual)?))$/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'tests/**/*.test.ts').flatMap((file) => {
    const source = parse(root, file)
    const ours = importedNames(source, /^@\//)
    const names = nodesOf(source).filter(ts.isIdentifier).filter(isRead)
    const local = nodesOf(source).filter((node) => ts.isBindingElement(node) || ts.isVariableDeclaration(node))
    const expected = names.filter(isExpected)
    const taken = [...expected, ...expected.flatMap((name) => valuesBehind(name, names))].filter(
      (name) => ours.has(name.text) && !isShadowed(name, local),
    )
    const found = new Map(taken.map((name) => [`${file}:${lineOf(source, name)}: ${name.text}`, name.text]))
    return [
      ...[...found].map(
        ([at, name]) =>
          `${at} of the app is what this test expects: write the value of ${name} out, worked out by hand`,
      ),
      ...nodesOf(source)
        .filter(ts.isCallExpression)
        .filter(saysNothing)
        .map((call) => `${file}:${lineOf(source, call)}: passes whatever the app does: check what the app answers`),
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isExpected(name: ts.Node): boolean {
  for (let node = name; !ts.isSourceFile(node); node = node.parent) {
    const call = node.parent
    if (!ts.isCallExpression(call) || call.expression === node) continue
    if (ts.isPropertyAccessExpression(call.expression) && COMPARES.test(call.expression.name.text)) return true
  }
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function saysNothing({ expression, arguments: wanted }: ts.CallExpression): boolean {
  if (!ts.isPropertyAccessExpression(expression)) return false
  const given = expression.expression
  if (!ts.isCallExpression(given) || given.expression.getText() !== 'expect') return false
  const parts = [...given.arguments, ...wanted].flatMap(nodesOf)
  if (parts.some(ts.isCallExpression)) return false
  const isSame = given.arguments[0]?.getText() === wanted[0]?.getText()
  return isSame || !parts.some((node) => ts.isIdentifier(node))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesBehind(name: ts.Identifier, all: ts.Identifier[]): ts.Identifier[] {
  const declared = declarationOf(name)
  if (!declared) return []
  const { scope, values } = declared
  const reads = all.filter((other) => other.text === name.text && isInside(other, scope))
  if (!reads.every(isExpected)) return []
  return values.flatMap((value) => nodesOf(value).filter(ts.isIdentifier).filter(isRead))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isShadowed = (name: ts.Identifier, local: ts.NamedDeclaration[]): boolean =>
  local.some((one) => one.name?.getText() === name.text && isInside(name, blockAround(one)))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function blockAround(node: ts.Node): ts.Node {
  return ts.isBlock(node) || ts.isSourceFile(node) ? node : blockAround(node.parent)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isInside = (node: ts.Node, outer: ts.Node): boolean => node.pos >= outer.pos && node.end <= outer.end

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function declarationOf(name: ts.Identifier): { scope: ts.Node; values: ts.Node[] } | null {
  for (let scope: ts.Node = name.parent; ; scope = scope.parent) {
    if (ts.isBlock(scope) || ts.isSourceFile(scope)) {
      const value = scope.statements
        .filter(ts.isVariableStatement)
        .flatMap(({ declarationList }) => [...declarationList.declarations])
        .find((one) => ts.isIdentifier(one.name) && one.name.text === name.text)?.initializer
      if (value) return ts.isArrowFunction(value) ? null : { scope, values: [value] }
    }
    if (ts.isArrowFunction(scope)) {
      const values = columnOf(name.text, scope)
      if (values) return { scope, values }
    }
    if (ts.isSourceFile(scope)) return null
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function columnOf(name: string, test: ts.ArrowFunction): ts.Node[] | null {
  const column = test.parameters.findIndex((one) => one.name.getText() === name)
  const property = test.parameters
    .flatMap((one) => (ts.isObjectBindingPattern(one.name) ? [...one.name.elements] : []))
    .find((one) => one.name.getText() === name)
  if (column < 0 && !property) return null
  const table = ts.isCallExpression(test.parent) && ts.isCallExpression(test.parent.expression)
  const [rows] = table ? nodesOf(test.parent.expression).filter(ts.isArrayLiteralExpression) : []
  return (rows?.elements ?? []).flatMap((row): readonly ts.Node[] => {
    if (ts.isArrayLiteralExpression(row)) return row.elements.slice(column, column + 1)
    if (!property || !ts.isObjectLiteralExpression(row)) return [row]
    const key = (property.propertyName ?? property.name).getText()
    return row.properties.filter((one) => one.name?.getText() === key)
  })
}
