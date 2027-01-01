import ts from 'typescript'
import { lineOf, list, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/code.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Closed lists: a file of src/shared/enums holds lists of words and, at once below each, the type made of it',
  'Nothing below: a file of src/shared/enums takes only other enums',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/shared/enums/kinds.ts': 'export interface Kind {\n  name: string\n}\n' },
  {
    'src/shared/enums/kinds.ts':
      "import { WORDS } from '@/shared/config/words'\n\nexport const KINDS = [...WORDS, 'a'] as const\n\nexport type Kind = (typeof KINDS)[number]\n",
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'src/shared/enums/*.ts').flatMap((file) => {
    const source = parse(root, file)
    const [taken, held] = [
      source.statements.filter(ts.isImportDeclaration),
      source.statements.filter((one) => !ts.isImportDeclaration(one)),
    ]
    const strangers = taken
      .filter(({ moduleSpecifier: from }) => !/^'(@\/shared\/enums\/|\.\/)/.test(from.getText()))
      .map((one) => `${file}:${lineOf(source, one)}: takes ${one.moduleSpecifier.getText()}: an enum takes only enums`)
    const others = held.flatMap((one, i) => {
      const name = nameOf(one)
      const at = `${file}:${lineOf(source, one)}`
      if (ts.isTypeAliasDeclaration(one)) {
        const list = held.at(i - 1)
        const isOfList = i > 0 && list && one.type.getText() === `(typeof ${nameOf(list)})[number]`
        return isOfList ? [] : [`${at}: ${name} is no type of the list above it: a shape goes to src/shared/schemas`]
      }
      if (!isListOfWords(one)) {
        return [
          `${at}: ${name} is no closed list: a shape goes to src/shared/schemas, a function to src/shared/calculations or src/shared/utils, a table to src/shared/config`,
        ]
      }
      const next = held.at(i + 1)
      return next && ts.isTypeAliasDeclaration(next) ? [] : [`${at}: write the type of ${name} at once below it`]
    })
    return [...strangers, ...others]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nameOf(one: ts.Statement): string {
  if (ts.isVariableStatement(one)) return one.declarationList.declarations.map(({ name }) => name.getText()).join()
  return ts.isDeclarationStatement(one) ? (one.name?.getText() ?? 'this') : 'this'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isListOfWords(one: ts.Statement): boolean {
  if (!ts.isVariableStatement(one)) return false
  return one.declarationList.declarations.every(({ initializer }) => {
    let value = initializer
    let isConst = false
    while (value && (ts.isAsExpression(value) || ts.isSatisfiesExpression(value))) {
      isConst ||= ts.isAsExpression(value) && value.type.getText() === 'const'
      value = value.expression
    }
    if (!isConst || !value || !ts.isArrayLiteralExpression(value)) return false
    return value.elements.every((word) =>
      ts.isSpreadElement(word) ? ts.isIdentifier(word.expression) : ts.isStringLiteral(word),
    )
  })
}
