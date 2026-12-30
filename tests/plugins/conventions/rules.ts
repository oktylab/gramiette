import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

export const guide = 'docs/guides/rules.md'

export const rules = [
  'Given everything: src/rules, src/domain and src/config read no clock, no chance, no network and no storage; the clock may be the default of a parameter',
  'One shape: no interface of src/domain has the same fields as a schema that sets no limits',
]

const PURE = 'src/{rules,domain,config}/**/*.ts'

const SHAPES = 'src/domain/*.ts'

const OUTSIDE = /^(Date\.now|Math\.random|fetch|crypto\.\w+|performance\.now|localStorage\.\w+)$/

const FEWEST = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, PURE)
  return [...files.flatMap((file) => outside(root, file)), ...twice(root, list(root, SHAPES))]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function outside(root: string, file: string): string[] {
  const source = parse(root, file)
  return nodesOf(source)
    .filter(
      (node) =>
        (ts.isCallExpression(node) && OUTSIDE.test(node.expression.getText())) ||
        (ts.isNewExpression(node) &&
          node.expression.getText() === 'Date' &&
          !node.arguments?.length &&
          !ts.findAncestor(node, ts.isParameter)),
    )
    .map((node) => `${file}:${lineOf(source, node)}: ${node.getText()}: a rule is given this by whoever calls it`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function twice(root: string, files: string[]): string[] {
  const schemas = new Map(
    list(root, 'src/{domain,contracts}/*.ts').flatMap((file) =>
      nodesOf(parse(root, file))
        .filter(ts.isCallExpression)
        .filter(({ expression }) => /^z\.(strictObject|object)$/.test(expression.getText().replace(/\s/g, '')))
        .flatMap(({ arguments: [fields] }): [string, string][] => {
          if (!fields || !ts.isObjectLiteralExpression(fields)) return []
          const names = fields.properties.map(({ name }) => name?.getText() ?? '...')
          if (/\.(min|max)\(/.test(fields.getText())) return []
          return names.length < FEWEST || names.includes('...') ? [] : [[keyOf(names), file]]
        }),
    ),
  )
  return files.flatMap((file) => {
    const source = parse(root, file)
    return nodesOf(source)
      .filter(ts.isInterfaceDeclaration)
      .flatMap((one) => {
        const schema = schemas.get(keyOf(one.members.map(({ name }) => name?.getText() ?? '')))
        if (!schema) return []
        const place = `${file}:${lineOf(source, one)}`
        return [`${place}: ${one.name.text} has the fields of a schema in ${schema}: infer the type from one schema`]
      })
  })
}

const keyOf = (names: string[]): string => [...names].sort().join()
