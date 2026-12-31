import ts from 'typescript'
import { inReworked } from '../notReworked'
import { lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

export const rules = ['Length: a test has at most 60 lines', 'Cases: a check in a loop says which case it is']

const MOST_IN_A_TEST = 60

const LOOPS = ['forEach', 'map', 'flatMap', 'every', 'some']

const lines = '\n'.repeat(MOST_IN_A_TEST)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'tests/shared/a.test.ts': `it('a', () => {${lines}})\n` },
  { 'tests/shared/a.test.ts': "it('a', () => {\n  for (const one of [1, 2]) expect(sum(one)).toBe(3)\n})\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const long = list(root, 'tests/**/*.test.ts').flatMap((file) => {
    const source = parse(root, file)
    return nodesOf(source)
      .filter(ts.isCallExpression)
      .filter((call) => ts.isExpressionStatement(call.parent) && /^it\b/.test(call.expression.getText()))
      .map((call) => ({ from: lineOf(source, call.arguments[0] ?? call), to: endOf(source, call) }))
      .filter(({ from, to }) => to - from >= MOST_IN_A_TEST)
      .map(
        ({ from, to }) =>
          `${file}:${from}: this test has ${to - from + 1} lines, ${MOST_IN_A_TEST} at most: it walks through more than one behaviour, so give the second a test of its own`,
      )
  })
  return [...long, ...inReworked(root, unsaidCases(root))]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unsaidCases(root: string): string[] {
  return list(root, 'tests/**/*.test.ts').flatMap((file) => {
    const source = parse(root, file)
    return nodesOf(source)
      .filter(ts.isCallExpression)
      .filter((call) => /^expect(\.soft)?$/.test(call.expression.getText()) && !call.arguments[1] && isInLoop(call))
      .map((call) => `${file}:${lineOf(source, call)}: does not say which case it is: expect.soft(value, 'the case')`)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isInLoop(node: ts.Node): boolean {
  for (let one = node.parent; !ts.isSourceFile(one); one = one.parent) {
    if (ts.isForOfStatement(one)) return true
    if (!ts.isCallExpression(one)) continue
    const { expression } = one
    if (ts.isPropertyAccessExpression(expression) && LOOPS.includes(expression.name.text)) return true
  }
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const endOf = (source: ts.SourceFile, node: ts.Node): number =>
  source.getLineAndCharacterOfPosition(node.getEnd()).line + 1
