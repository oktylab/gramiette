import ts from 'typescript'
import { OWN_WORKER } from '../../../tooling/settings/ownWorker'
import { exists, importedNames, lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Real app: no part of the app is mocked, spied on or replaced',
  'Reasons: a test with a worker of its own stands with its reason in tooling/settings/ownWorker.ts',
  'Put back: a class of the window is changed with stubElement, as all tests of a worker share it',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const OURS = /^['"](@\/|\.)/

const CHANGED = /^(Reflect\.set|Object\.(assign|defineProperty|defineProperties))$/

const THERE = Object.fromEntries(Object.keys(OWN_WORKER).map((file) => [file, '']))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { ...THERE, 'tests/shared/a.test.ts': "vi.mock('@/shared/utils/sum')\n" },
  { ...THERE, 'tests/shared/a.test.ts': "vi.mock('pbf')\n" },
  {
    ...THERE,
    'tests/plugins/wide.ts': "Object.defineProperty(HTMLElement.prototype, 'clientWidth', { value: 390 })\n",
    'tooling/access/judge.ts': 'Object.assign(page.defaultView?.HTMLCanvasElement.prototype ?? {}, { getContext })\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const bare = Object.entries(OWN_WORKER).filter(([, reason]) => !reason.trim())
  const gone = Object.keys(OWN_WORKER).filter((file) => !exists(root, file))
  return [
    ...gone.map((file) => `${file}: is not there: take it off the list in tooling/settings/ownWorker.ts`),
    ...bare.map(
      ([file]) => `${file}: has no reason: write into tooling/settings/ownWorker.ts why it needs its own worker`,
    ),
    ...list(root, 'tests/**/*.{test,it}.ts').flatMap((file) => replacedParts(parse(root, file), file)),
    ...list(root, '{tests,tooling}/**/*.ts').flatMap((file) => lastingParts(parse(root, file), file)),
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
      if (/^vi\.(mock|doMock|resetModules)$/.test(name) && !(file in OWN_WORKER)) {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lastingParts(source: ts.SourceFile, file: string): string[] {
  return nodesOf(source)
    .filter(ts.isCallExpression)
    .filter((call) => CHANGED.test(call.expression.getText(source)))
    .filter((call) => /\.prototype\b/.test(call.arguments[0]?.getText(source) ?? ''))
    .map(
      (call) =>
        `${file}:${lineOf(source, call)}: stays changed for every test after it: change the one element or document, or take stubElement of tests/plugins/stubs/elements.ts`,
    )
}
