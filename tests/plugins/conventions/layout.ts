import ts from 'typescript'
import { lineOf, list, parse } from './tree'

const STEPS = ['it', 'beforeAll', 'beforeEach', 'afterEach', 'afterAll']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A test file holds its imports and types, what its tests ask for by name, and one group of tests for each behaviour. No
// constant, no function and no variable stands beside them: what makes data is a builder, and what several tests share is
// a fixture.
export function problems(root: string): string[] {
  return list(root, 'tests/**/*.{test,it}.ts').flatMap((file) => {
    const source = parse(root, file)
    const says = (node: ts.Node, problem: string): string => `${file}:${lineOf(source, node)}: ${problem}`
    return source.statements.flatMap((one) => {
      if (rootOf(one) === 'describe') return inGroup(one).flatMap((node) => misfit(node, says))
      return isTopLevel(one) ? [] : declared(one, says)
    })
  })
}

type Says = (node: ts.Node, problem: string) => string

const isTopLevel = (node: ts.Statement): boolean =>
  ts.isImportDeclaration(node) ||
  ts.isTypeAliasDeclaration(node) ||
  ts.isInterfaceDeclaration(node) ||
  /^(vi|ruleTester)\b/.test(node.getText())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function declared(node: ts.Statement, says: Says): string[] {
  if (!ts.isVariableStatement(node)) return [says(node, wayOut(nameIn(node)))]
  return node.declarationList.declarations
    .filter((one) => !isFixture(one))
    .map((one) => says(one, wayOut(one.name.getText())))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misfit(node: ts.Statement, says: Says): string[] {
  if (STEPS.includes(rootOf(node))) return []
  const isOwnIt = ts.isVariableStatement(node) && node.declarationList.declarations.every(isFixture)
  return isOwnIt ? [] : [says(node, wayOut(nameIn(node)))]
}

const wayOut = (name: string): string =>
  `${name} is no test: write the value in the test that needs it, make it a fixture, const it = base.extend('name', …), or put what makes data into plugins/builders/`

const isFixture = (one: ts.VariableDeclaration): boolean =>
  one.name.getText() === 'it' &&
  !!one.initializer &&
  ts.isCallExpression(one.initializer) &&
  ts.isPropertyAccessExpression(one.initializer.expression) &&
  one.initializer.expression.name.text === 'extend'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const nameIn = (node: ts.Statement): string => {
  if (ts.isFunctionDeclaration(node)) return node.name?.text ?? 'this'
  return ts.isVariableStatement(node)
    ? node.declarationList.declarations.map(({ name }) => name.getText()).join(', ')
    : (node.getText().split('\n', 1)[0] ?? '').slice(0, 40)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inGroup(node: ts.Statement): ts.Statement[] {
  const group = ts.isExpressionStatement(node) && ts.isCallExpression(node.expression) ? node.expression : null
  const body = group?.arguments.at(-1)
  return body && ts.isArrowFunction(body) && ts.isBlock(body.body) ? [...body.body.statements] : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `it` for `it.for([…])('…', …)`.
function rootOf(node: ts.Statement): string {
  let one: ts.Node = ts.isExpressionStatement(node) ? node.expression : node
  while (ts.isCallExpression(one) || ts.isPropertyAccessExpression(one) || ts.isTaggedTemplateExpression(one)) {
    one = ts.isTaggedTemplateExpression(one) ? one.tag : one.expression
  }
  return ts.isIdentifier(one) ? one.text : ''
}
