import ts from 'typescript'
import { importedNames, isRead, lineOf, list, nodesOf, parse } from './tree'

const COMPARES =
  /^to(Be|Equal|StrictEqual|MatchObject|Contain|ContainEqual|HaveLength|HaveBeenCalledWith|Be(CloseTo|(Greater|Less)Than(OrEqual)?))$/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a test expects is written by hand. A value made with the app's own code, or read from its constants, follows
// every mistake of that code. It is found inside the matcher, in a local name that only matchers read, and in a column
// of a table of cases that only they read.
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
    return [...found].map(
      ([at, name]) => `${at} of the app is what this test expects: write the value of ${name} out, worked out by hand`,
    )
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
// The names in what a name stands for, when nothing but matchers reads it.
function valuesBehind(name: ts.Identifier, all: ts.Identifier[]): ts.Identifier[] {
  const declared = declarationOf(name)
  if (!declared) return []
  const { scope, values } = declared
  const reads = all.filter((other) => other.text === name.text && isInside(other, scope))
  if (!reads.every(isExpected)) return []
  return values.flatMap((value) => nodesOf(value).filter(ts.isIdentifier).filter(isRead))
}

// A name of the test's own, where the app has one too.
const isShadowed = (name: ts.Identifier, local: ts.NamedDeclaration[]): boolean =>
  local.some((one) => one.name?.getText() === name.text && isInside(name, blockAround(one)))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function blockAround(node: ts.Node): ts.Node {
  return ts.isBlock(node) || ts.isSourceFile(node) ? node : blockAround(node.parent)
}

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
// `it.each([[1, A], [2, B]])('…', (n, letter) => …)`: A and B for `letter`; null when the function has no such parameter.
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
