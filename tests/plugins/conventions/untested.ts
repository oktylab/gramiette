import ts from 'typescript'
import { exists, list, nodesOf, parse, placeOf } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/code.md'

export const rules = ['Tested: a calculation is called by a test, by the engine or by a page']

const PURE = ['src/shared/calculations/', 'src/backend/utils/']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const APP = [
  'src/{backend/{services,clients,entrypoints,core,database},shared/{schemas,core}}/**/*.ts',
  'src/frontend/**/*.{ts,tsx}',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/shared/calculations/diary/sum.ts': 'export function sum(): void {}\n' },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const rules = list(root, ...PURE.map((folder) => `${folder}**/*.ts`))
  const tests = list(root, 'tests/**/*.ts')
  const tested = tests.flatMap((file) => called(root, file)).map(({ from }) => from)
  const isRun = new Set([...tests, ...list(root, ...APP), ...tested.filter((file) => !isPure(file))])
  const reached = new Set<string>()
  for (const file of isRun) {
    for (const { from, name } of called(root, file)) {
      if (!isPure(from)) continue
      reached.add(`${from} ${name}`)
      isRun.add(from)
    }
  }
  return rules.flatMap((file) =>
    functionsOf(parse(root, file))
      .filter(({ name, isUsedHere }) => !reached.has(`${file} ${name}`) && !(isRun.has(file) && isUsedHere))
      .map(
        ({ name }) =>
          `${file}: ${name} is called by no test, no endpoint and no page: delete it, or show from outside what it is for`,
      ),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isPure = (file: string): boolean => PURE.some((folder) => file.startsWith(folder))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isExported = (one: ts.Statement): boolean =>
  ts.canHaveModifiers(one) && !!ts.getModifiers(one)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)
