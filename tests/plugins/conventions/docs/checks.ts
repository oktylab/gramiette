import { exists, list, read } from '../tree'
import type { Doc } from './text'

const MODULES = 'tests/plugins/conventions/'

const IS_CONVENTION = /^export (async )?function problems\b/m

const NAMED = /^export const guide = '([^']+)'$/m

const LISTED = /^export const rules = \[/m

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function checkProblems(root: string, guides: Doc[]): string[] {
  const textOf = new Map(guides.map(({ file, lines }) => [file, lines.map(({ text }) => text).join('\n')]))
  const conventions = list(root, `${MODULES}*.ts`, `${MODULES}*/index.ts`).filter((file) =>
    IS_CONVENTION.test(read(root, file)),
  )
  const lint = list(root, 'tooling/eslint/*.mjs').filter((file) =>
    /^export default \{\n {2}meta:/m.test(read(root, file)),
  )
  return [
    ...conventions.flatMap((file) => conventionProblems(root, file, textOf)),
    ...lint
      .filter((file) => ![...textOf.values()].some((text) => text.includes(`\`${file}\``)))
      .map(
        (file) =>
          `${file}: no guide says what it refuses: add a row to "What the checks hold" of the guide it belongs to`,
      ),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function conventionProblems(root: string, file: string, textOf: Map<string, string>): string[] {
  const text = read(root, file)
  const guide = NAMED.exec(text)?.[1]
  const named = file.replace(/index\.ts$/, '')
  if (!LISTED.test(text)) return [`${file}: lacks export const rules = […]: each rule it checks, as 'Name: what holds'`]
  if (!guide || !exists(root, guide))
    return [`${file}: lacks export const guide = 'docs/guides/<name>.md', the guide with its reasons`]
  if (textOf.get(guide)?.includes(`\`${named}\``)) return []
  return [`${guide}: does not name \`${named}\`: add a row to "What the checks hold" that says what it refuses`]
}
