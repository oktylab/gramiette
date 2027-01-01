import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'One table: a file with a table holds one, and is named after it',
  'Inferred types: a row has no interface, its types are $inferSelect and $inferInsert of the table',
  'Named a row: such a type ends in Row, because the same word without it is what the app gets',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/backend/database/tables/days.ts': 'const days = pgTable()\n\nconst foods = pgTable()\n' },
  { 'src/backend/database/tables/entries.ts': 'const entries = pgTable()\n\ninterface NewEntryRow {}\n' },
  { 'src/backend/database/tables/days.ts': 'const days = pgTable()\n\ntype Day = typeof days.$inferSelect\n' },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'src/backend/database/tables/*.ts').flatMap((file) => {
    const source = parse(root, file)
    const tables = nodesOf(source)
      .filter(ts.isVariableDeclaration)
      .filter(({ initializer }) => /^pgTable\(/.test(initializer?.getText() ?? ''))
      .map(({ name }) => name.getText())
    const [table, ...more] = tables
    if (!table) return []
    return [
      ...more.map((name) => `${file}: give the table ${name} a file of its own`),
      ...(file.endsWith(`/${table}.ts`) ? [] : [`${file}: holds the table ${table}: call both the same`]),
      ...nodesOf(source)
        .filter(ts.isInterfaceDeclaration)
        .filter(({ name }) =>
          name.text
            .toLowerCase()
            .replace(/^new/, '')
            .startsWith(table.replace(/(ie)?s$/, '').toLowerCase()),
        )
        .map((one) => `${file}:${lineOf(source, one)}: infer ${one.name.text} from ${table}`),
      ...nodesOf(source)
        .filter(ts.isTypeAliasDeclaration)
        .filter(({ name, type }) => /\$infer(Select|Insert)/.test(type.getText()) && !/^[A-Z]\w*Row$/.test(name.text))
        .map(
          (one) =>
            `${file}:${lineOf(source, one)}: ${one.name.text} is a row of the table: call it ${one.name.text}Row`,
        ),
    ]
  })
}
