import path from 'node:path'
import ts from 'typescript'
import { placeOf } from './names'
import { exists, imports, lineOf, list, nodesOf, parse } from './tree'

export const guide = 'docs/guides/tests.md'

export const rules = [
  'Data only: a fixture checks nothing',
  'Once: no fixture stands twice',
  'Place: a fixture stands beside the tests that use it, and in tests/plugins/it/ once several subjects do',
]

const ONE_SUBJECT = 'tests/**/*.it.ts'

const SEVERAL = 'tests/plugins/it/*.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const tests = list(root, 'tests/**/*.test.ts')
  const all = [...tests, ...list(root, ONE_SUBJECT, SEVERAL)].flatMap((file) => fixturesIn(parse(root, file), file))
  return [
    ...copied(all),
    ...all
      .filter(({ body }) => nodesOf(body).some((node) => ts.isIdentifier(node) && node.text === 'expect'))
      .map(({ at, name }) => `${at}: ${name} checks something: let it answer, and expect it in the test`),
    ...misplaced(root, tests),
  ]
}

interface Fixture {
  at: string
  name: string
  body: ts.Node
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fixturesIn(source: ts.SourceFile, file: string): Fixture[] {
  return nodesOf(source).flatMap((node) => {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return []
    const [name] = node.arguments
    const body = node.arguments.at(-1)
    if (node.expression.name.text !== 'extend' || !name || !body || !ts.isArrowFunction(body)) return []
    return [{ at: `${file}:${lineOf(source, name)}`, name: name.getText(), body }]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function copied(all: Fixture[]): string[] {
  const byText = Map.groupBy(all, ({ name, body }) => `${name} ${body.getText().replace(/\s+/g, ' ')}`)
  return [...byText.values()].flatMap(([first, ...others]) =>
    others.map(({ at, name }) => `${at}: ${name} is a copy of ${first?.at}: share it in Name.it.ts, or in plugins/it/`),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misplaced(root: string, tests: string[]): string[] {
  const usersOf = Map.groupBy(
    tests.flatMap((test) => imports(root, test).map(({ to }) => ({ to: `${to}.ts`, test }))),
    ({ to }) => to,
  )
  const subjects = (file: string): string[] => [
    ...new Set((usersOf.get(file) ?? []).map(({ test }) => subjectOf(root, test))),
  ]
  return [
    ...list(root, ONE_SUBJECT).flatMap((file) => {
      const others = subjects(file).filter((one) => one !== placeOf(file))
      if (others.length) return [`${file}: ${others.join(', ')} uses it too: move it to tests/plugins/it/`]
      const count = new Set((usersOf.get(file) ?? []).map(({ test }) => test)).size
      return count > 1 ? [] : [`${file}: ${count} file uses it: write it into that file`]
    }),
    ...list(root, SEVERAL).flatMap((file) => {
      const users = subjects(file)
      return users.length > 1 ? [] : [`${file}: only tests of ${users[0] ?? 'nothing'} use it: move it beside them`]
    }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function subjectOf(root: string, test: string): string {
  const whole = test.replace(/^tests\//, 'src/').replace(/\.test\.ts$/, '')
  return path.extname(whole) && ['.ts', '.tsx'].some((end) => exists(root, whole + end)) ? whole : placeOf(test)
}
