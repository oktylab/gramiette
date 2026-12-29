import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

const MOST_IN_A_TEST = 30
const MOST_IN_A_FILE = 150

// One test says one thing, and one file is read in one go.
export function problems(root: string): string[] {
  return list(root, 'tests/**/*.test.ts').flatMap((file) => {
    const source = parse(root, file)
    // the separators and empty lines are air
    const lines = source.text.split('\n').filter((line) => !/^\s*(\/{20,})?$/.test(line)).length
    const long = nodesOf(source)
      .filter(ts.isCallExpression)
      .filter((call) => ts.isExpressionStatement(call.parent) && /^it\b/.test(call.expression.getText()))
      // the table of an it.each is not counted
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
