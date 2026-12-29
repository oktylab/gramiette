import ts from 'typescript'
import ownWorker from '../../../tooling/ownWorker.json'
import { importedNames, exists, lineOf, list, nodesOf, parse } from './tree'

// '@/...' or a path. A package of another scope ('@electric-sql/...') is not ours.
const OURS = /^['"](@\/|\.)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the vitest rules of ESLint cannot see: what a test replaces, and who gets a worker to itself.
export function problems(root: string): string[] {
  const gone = Object.keys(ownWorker).filter((file) => !exists(root, file))
  return [
    ...gone.map((file) => `${file}: is not there: take it off the list in tooling/ownWorker.json`),
    ...list(root, 'tests/**/*.{test,it}.ts').flatMap((file) => replacedParts(parse(root, file), file)),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function replacedParts(source: ts.SourceFile, file: string): string[] {
  const ours = importedNames(source, /^(@\/|\.)/)
  return nodesOf(source)
    .filter(ts.isCallExpression)
    .flatMap((call) => {
      const name = call.expression.getText(source)
      const [first = ''] = call.arguments.map((argument) => argument.getText(source))
      const at = `${file}:${lineOf(source, call)}`
      if (/^vi\.(mock|doMock)$/.test(name) && OURS.test(first)) {
        return [`${at}: mocks a part of the app: drive the real one, and stub only the network`]
      }
      if (/^vi\.(mock|doMock|resetModules)$/.test(name) && !(file in ownWorker)) {
        return [`${at}: ${name} changes the code for every file of the worker: put back what the test changed instead`]
      }
      if (/^vi\.(stubGlobal|spyOn)$/.test(name) && /^\(?['"]fetch/.test(first)) {
        return [`${at}: stubs the network itself: say what an address answers with network()`]
      }
      if (name === 'vi.spyOn' && ours.has(/^\w+/.exec(first)?.[0] ?? '')) {
        return [`${at}: replaces ${first}, a part of the app: let it work, and check what comes of it`]
      }
      return []
    })
}
