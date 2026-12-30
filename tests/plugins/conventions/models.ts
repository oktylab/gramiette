import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

export const guide = 'docs/guides/database.md'

export const rules = [
  'One table: a file with a table holds one, and is named after it',
  'Inferred types: a row has no interface, its types are $inferSelect and $inferInsert of the table',
]

export function problems(root: string): string[] {
  return list(root, 'src/models/*.ts').flatMap((file) => {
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
        .filter(({ name }) => name.text.toLowerCase().startsWith(table.replace(/s$/, '').toLowerCase()))
        .map((one) => `${file}:${lineOf(source, one)}: infer ${one.name.text} from ${table}`),
    ]
  })
}
