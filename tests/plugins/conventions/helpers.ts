import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

interface Helper {
  name: string
  file: string
  line: number
  /** what it does, for a function */
  body?: ts.Node | undefined
}

const SHARED = 'tests/plugins/{*,builders/*,stubs/*}.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One name, one helper, in its place: the next test finds the one there is instead of writing a second.
export function problems(root: string): string[] {
  const tests = list(root, 'tests/**/*.test.ts')
  const shared = list(root, SHARED)
  const own = tests.flatMap((file) => functionsOf(parse(root, file), file))
  const given = shared.flatMap((file) => exportsOf(parse(root, file), file))
  const users = [
    ...tests,
    ...shared,
    ...list(root, 'tests/{sim,plugins/conventions,plugins/it}/*.ts', 'tests/**/*.it.ts'),
    'tests/setup.ts',
  ]
  const words = new Map(users.map((file) => [file, wordsOf(parse(root, file))]))
  return [
    ...namedTwice([...given, ...own]),
    ...own.flatMap((helper) => doesTooMuch(helper)),
    ...given.flatMap((helper) => unused(helper, words)),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function namedTwice(helpers: Helper[]): string[] {
  return [...Map.groupBy(helpers, ({ name }) => name)].flatMap(([name, [first, ...others]]) =>
    others.map(
      ({ file, line }) =>
        `${file}:${line}: ${name} is a helper of ${first?.file}:${first?.line} too: use that one from builders/, support/ or stubs/, or name this one after what is different about it`,
    ),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A helper prepares or asks. What it decides or checks is not seen where the test is read.
function doesTooMuch({ name, file, line, body }: Helper): string[] {
  if (!body) return []
  const found = nodesOf(body).flatMap((node) => {
    if (ts.isIfStatement(node)) return ['an if']
    if (ts.isTryStatement(node)) return ['a try']
    if (ts.isIterationStatement(node, false)) return ['a loop']
    return ts.isIdentifier(node) && node.text === 'expect' ? ['an expect'] : []
  })
  const why = [...new Set(found)].join(' and ')
  return why ? [`${file}:${line}: ${name} holds ${why}: say it in the test, or make it a builder`] : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One user is enough: a test file has no place for a helper of its own.
function unused({ name, file, line }: Helper, words: ReadonlyMap<string, Words>): string[] {
  const place = file.slice(file.lastIndexOf('/'), -'.ts'.length)
  const isUsed = [...words].some(([user, { names, texts }]) =>
    user === file ? (names.get(name) ?? 0) > 1 : names.has(name) && texts.some((text) => text.endsWith(place)),
  )
  return isUsed ? [] : [`${file}:${line}: nobody uses ${name}: delete it`]
}

interface Words {
  /** how often each name stands there */
  names: Map<string, number>
  texts: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of a file, once for all helpers that are looked for in it.
function wordsOf(source: ts.SourceFile): Words {
  const names = new Map<string, number>()
  const texts: string[] = []
  for (const node of nodesOf(source)) {
    if (ts.isIdentifier(node)) names.set(node.text, (names.get(node.text) ?? 0) + 1)
    else if (ts.isStringLiteral(node)) texts.push(`/${node.text}`)
  }
  return { names, texts }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The named functions beside the tests of a file, not those inside one test.
function functionsOf(source: ts.SourceFile, file: string): Helper[] {
  return nodesOf(source).flatMap((node): Helper[] => {
    const at = { file, line: lineOf(source, node) }
    if (ts.isFunctionDeclaration(node) && node.name && !isInTest(node))
      return [{ ...at, name: node.name.text, body: node }]
    if (!ts.isVariableDeclaration(node) || !ts.isIdentifier(node.name) || isInTest(node)) return []
    const value = node.initializer
    return value && ts.isArrowFunction(value) ? [{ ...at, name: node.name.text, body: value }] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isInTest(node: ts.Node): boolean {
  for (let one = node; !ts.isSourceFile(one); one = one.parent) {
    if (ts.isCallExpression(one) && /^(it|test|before|after)/.test(one.expression.getText())) return true
  }
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function exportsOf(source: ts.SourceFile, file: string): Helper[] {
  return source.statements.flatMap((one) => {
    const kinds = ts.canHaveModifiers(one) ? (ts.getModifiers(one) ?? []).map(({ kind }) => kind) : []
    if (!kinds.includes(ts.SyntaxKind.ExportKeyword) || kinds.includes(ts.SyntaxKind.DefaultKeyword)) return []
    const line = lineOf(source, one)
    if (ts.isVariableStatement(one)) {
      return one.declarationList.declarations.map(({ name }) => ({ name: name.getText(), file, line }))
    }
    const isValue = ts.isFunctionDeclaration(one) || ts.isClassDeclaration(one)
    return isValue && one.name ? [{ name: one.name.text, file, line }] : []
  })
}
