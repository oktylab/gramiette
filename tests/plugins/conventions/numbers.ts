import ts from 'typescript'
import { ticked } from './docs/text'
import { list, parse, read } from './tree'

export const guide = 'docs/guides/rules.md'

export const rules = ['Explained: every number of the energy model and of the ways has a row in its guide']

const EXPLAINED: Record<string, string> = {
  'src/config/energy/*.ts': 'docs/guides/energy.md',
  'src/config/{activity,height,smooth}.ts': 'docs/guides/ways.md',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return Object.entries(EXPLAINED).flatMap(([files, guide]) => {
    const said = new Set(ticked(read(root, guide)))
    return list(root, files).flatMap((file) =>
      numbersOf(parse(root, file))
        .filter(({ whole, name }) => !said.has(whole) && !said.has(name))
        .map(
          ({ name }) => `${file}: ${name} has no row in ${guide}: write what it is, its unit and where it comes from`,
        ),
    )
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function numbersOf(source: ts.SourceFile): { whole: string; name: string }[] {
  return source.statements.filter(ts.isVariableStatement).flatMap(({ declarationList }) =>
    declarationList.declarations.flatMap(({ name, initializer }) => {
      const whole = name.getText()
      const value = initializer && plain(initializer)
      if (!value || !ts.isObjectLiteralExpression(value)) return [{ whole, name: whole }]
      return value.properties.map((one) => ({ whole, name: `${whole}.${one.name?.getText() ?? ''}` }))
    }),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function plain(value: ts.Expression): ts.Expression {
  return ts.isAsExpression(value) || ts.isSatisfiesExpression(value) ? plain(value.expression) : value
}
