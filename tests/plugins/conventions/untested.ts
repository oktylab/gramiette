import ts from 'typescript'
import { exists, list, nodesOf, parse, placeOf } from './tree'

const RULES = 'src/rules/'
// Answers the endpoints, and the tests ask all of those (asked.ts).
const ENGINE = 'src/{services,clients,entrypoints,contracts,core,models}/**/*.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A calculation that only a screen calls is asked by no endpoint, so nothing would show that it is wrong. A test calls
// it, or calls the file of the screen that uses it.
export function problems(root: string): string[] {
  const rules = list(root, `${RULES}**/*.ts`)
  const tests = list(root, 'tests/**/*.ts')
  const tested = tests.flatMap((file) => called(root, file)).map(({ from }) => from)
  const isRun = new Set([...tests, ...list(root, ENGINE), ...tested.filter((file) => !file.startsWith(RULES))])
  const reached = new Set<string>()
  // a set gives what is added on the way too: a file with a reached function runs what it imports
  for (const file of isRun) {
    for (const { from, name } of called(root, file)) {
      if (!from.startsWith(RULES)) continue
      reached.add(`${from} ${name}`)
      isRun.add(from)
    }
  }
  return rules.flatMap((file) =>
    functionsOf(parse(root, file))
      .filter(({ name, isUsedHere }) => !reached.has(`${file} ${name}`) && !(isRun.has(file) && isUsedHere))
      .map(
        ({ name }) =>
          `${file}: ${name} is called by no test and no endpoint: test it, or delete it when nobody needs it`,
      ),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The values a file imports from ours, types left out.
function called(root: string, file: string): { from: string; name: string }[] {
  return parse(root, file).statements.flatMap((one) => {
    if (!ts.isImportDeclaration(one) || !ts.isStringLiteral(one.moduleSpecifier)) return []
    const { importClause: clause, moduleSpecifier } = one
    const from = `${placeOf(moduleSpecifier.text, file)}.ts`
    const named = clause?.namedBindings
    if (!clause || clause.isTypeOnly || !named || !ts.isNamedImports(named)) return []
    if (!exists(root, from)) return []
    return named.elements
      .filter(({ isTypeOnly }) => !isTypeOnly)
      .map(({ name, propertyName }) => ({ from, name: (propertyName ?? name).text }))
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a file exports to be called; a plain value is no calculation.
function functionsOf(source: ts.SourceFile): { name: string; isUsedHere: boolean }[] {
  const words = nodesOf(source).filter(ts.isIdentifier)
  return source.statements
    .filter((one) => isExported(one))
    .flatMap((one) => {
      if (ts.isFunctionDeclaration(one)) return one.name ? [one.name.text] : []
      if (!ts.isVariableStatement(one)) return []
      return one.declarationList.declarations
        .filter(({ initializer }) => initializer && ts.isArrowFunction(initializer))
        .map(({ name }) => name.getText())
    })
    .map((name) => ({ name, isUsedHere: words.filter(({ text }) => text === name).length > 1 }))
}

const isExported = (one: ts.Statement): boolean =>
  ts.canHaveModifiers(one) && !!ts.getModifiers(one)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)
