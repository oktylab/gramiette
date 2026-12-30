import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

export const guide = 'docs/guides/tests.md'

export const rules = ['Length: a test has at most 30 lines and a file at most 150']

const MOST_IN_A_TEST = 30

const MOST_IN_A_FILE = 150

export function problems(root: string): string[] {
  return list(root, 'tests/**/*.test.ts').flatMap((file) => {
    const source = parse(root, file)
    const lines = source.text.split('\n').filter((line) => !/^\s*(\/{20,})?$/.test(line)).length
    const long = nodesOf(source)
      .filter(ts.isCallExpression)
      .filter((call) => ts.isExpressionStatement(call.parent) && /^it\b/.test(call.expression.getText()))
      .map((call) => ({ from: lineOf(source, call.arguments[0] ?? call), to: endOf(source, call) }))
      .filter(({ from, to }) => to - from >= MOST_IN_A_TEST)
    return [
      ...(lines > MOST_IN_A_FILE
        ? [`${file}: ${lines} lines, ${MOST_IN_A_FILE} at most: split it by topic, as Name.topic.test.ts`]
        : []),
      ...long.map(
        ({ from, to }) =>
          `${file}:${from}: this test has ${to - from + 1} lines, ${MOST_IN_A_TEST} at most: make a table of its cases, or a test of each thing it says`,
      ),
    ]
  })
}

const endOf = (source: ts.SourceFile, node: ts.Node): number =>
  source.getLineAndCharacterOfPosition(node.getEnd()).line + 1
