import path from 'node:path'
import ts from 'typescript'
import { exists, lineOf, list, nodesOf, parse } from './tree'

// '@/...' or a path. A package of another scope ('@electric-sql/...') is not ours.
const OURS = /^['"](@\/|\.)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the vitest rules of ESLint cannot see: where a test stands, and what it replaces.
export function problems(root: string): string[] {
  return list(root, 'tests/**/*.test.ts').flatMap((file) => [
    ...misplaced(root, file),
    ...replacedParts(parse(root, file), file),
  ])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misplaced(root: string, file: string): string[] {
  const folder = path
    .dirname(file)
    .replace(/^tests\/(?!tooling)/, 'src/')
    .replace(/^tests\//, '')
  if (exists(root, folder)) return []
  return [`${file}: there is no ${folder}/: put the test in the folder of what it tests`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function replacedParts(source: ts.SourceFile, file: string): string[] {
  return nodesOf(source)
    .filter(ts.isCallExpression)
    .flatMap((call) => {
      const name = call.expression.getText(source)
      const [first = ''] = call.arguments.map((argument) => argument.getText(source))
      const at = `${file}:${lineOf(source, call)}`
      if (/^vi\.(mock|doMock)$/.test(name) && OURS.test(first)) {
        return [`${at}: mocks a part of the app: drive the real one, and stub only the network`]
      }
      if (/^vi\.(stubGlobal|spyOn)$/.test(name) && /^\(?['"]fetch/.test(first)) {
        return [`${at}: stubs the network itself: say what an address answers with network()`]
      }
      return []
    })
}
