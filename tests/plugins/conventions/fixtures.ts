import path from 'node:path'
import ts from 'typescript'
import { placeOf } from './names'
import { nodesOf, parse, exists, imports, lineOf, list } from './tree'

const ONE_SUBJECT = 'tests/**/*.it.ts'
const SEVERAL = 'tests/plugins/it/*.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What tests ask for by name stands once, as near to them as it can: in the file, in Name.it.ts beside the files of Name,
// or in plugins/it/ when tests of several subjects need it. It prepares and asks; what is expected is said in the test.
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
// `.extend('name', …)`, with a function. A value, as a date, may stand in two files.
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
// `src/…/draft` for draft.test.ts and draft.again.test.ts; a name with a dot of its own is a subject of its own.
function subjectOf(root: string, test: string): string {
  const whole = test.replace(/^tests\//, 'src/').replace(/\.test\.ts$/, '')
  return path.extname(whole) && ['.ts', '.tsx'].some((end) => exists(root, whole + end)) ? whole : placeOf(test)
}
