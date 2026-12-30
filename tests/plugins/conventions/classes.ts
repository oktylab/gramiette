import ts from 'typescript'
import { lineOf, list, parse } from './tree'

export function classProblems(root: string, folder: string, base: string): string[] {
  return list(root, `src/${folder}/**/*.ts`).flatMap((file) => {
    const source = parse(root, file)
    const found = source.statements.filter((one) => !ts.isImportDeclaration(one))
    const beside = found.filter((one) => !ts.isClassDeclaration(one))
    const classes = found.filter(ts.isClassDeclaration)
    return [
      ...beside.map(
        (one) =>
          `${file}:${lineOf(source, one)}: only the class stands here: move this to src/domain, src/config or src/rules`,
      ),
      ...classes
        .filter((one) => !file.endsWith('Memory.ts') && parentOf(one) !== base)
        .map((one) => `${file}:${lineOf(source, one)}: extends ${base}`),
    ]
  })
}

const parentOf = (one: ts.ClassDeclaration): string =>
  one.heritageClauses?.at(0)?.types.at(0)?.expression.getText() ?? ''
