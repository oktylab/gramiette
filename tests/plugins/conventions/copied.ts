import ts from 'typescript'
import { importedNames, lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

export const rules = ['Copied: no test checks a table of the app against the same table written again']

const TABLES = /\/(config|enums)\//

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'tests/shared/a.test.ts':
      "import { MASS_UNITS } from '@/shared/config/foods/units'\n\nit('a', () => {\n  expect(MASS_UNITS.lb).toBe(453.6)\n})\n",
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'tests/{backend,frontend,shared}/**/*.test.ts').flatMap((file) => {
    const source = parse(root, file)
    const tables = importedNames(source, TABLES)
    return nodesOf(source)
      .filter(ts.isCallExpression)
      .filter((call) => /^expect(\.soft)?$/.test(call.expression.getText()) && tables.has(rootOf(call.arguments[0])))
      .map(
        (call) =>
          `${file}:${lineOf(source, call)}: writes ${rootOf(call.arguments[0])} down a second time: check what the app does with it`,
      )
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rootOf(node: ts.Node | undefined): string {
  if (!node) return ''
  if (ts.isCallExpression(node) && /^Object\.\w+$/.test(node.expression.getText())) return rootOf(node.arguments[0])
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) return rootOf(node.expression)
  return ts.isIdentifier(node) ? node.text : ''
}
