import ts from 'typescript'
import { lineOf, list, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function classProblems(root: string, folder: string, base: string): string[] {
  return list(root, `src/${folder}/**/*.ts`).flatMap((file) => {
    const source = parse(root, file)
    const found = source.statements.filter((one) => !ts.isImportDeclaration(one))
    const beside = found.filter((one) => !ts.isClassDeclaration(one))
    const classes = found.filter(ts.isClassDeclaration)
    return [
      ...(classes.length === 1 ? [] : [`${file}: holds ${classes.length} classes: each file is one`]),
      ...beside.map(
        (one) =>
          `${file}:${lineOf(source, one)}: only the class stands here: move this to src/backend/utils, config or schemas`,
      ),
      ...classes
        .filter((one) => parentOf(one) !== base)
        .map((one) => `${file}:${lineOf(source, one)}: extends ${base}`),
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const parentOf = (one: ts.ClassDeclaration): string =>
  one.heritageClauses?.at(0)?.types.at(0)?.expression.getText() ?? ''
