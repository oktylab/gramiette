import { exists, imports, list } from './tree'

// What stands in tests/ and is neither a test nor what tests share.
const NO_TEST = /^tests\/(plugins\/|sim\/|setup\.ts$|tooling\/eslint\/(ruleTester|rules\.d)\.ts$)/

// Tests of something that no file of ours is named after. The list is closed: most tests have a place beside others.
const NAMED_BY_WHAT_THEY_SAY: Record<string, string> = {
  'tests/app/designTokens.test.ts': 'reads the stylesheets, which are several files',
  'tests/app/textContrast.test.ts': 'reads the stylesheets, which are several files',
  'tests/services/analytics/yearOfEntries.test.ts': 'opens every screen on a year of entries, to time them',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `Name.test.ts` or `Name.topic.test.ts` tests `Name` in the same folder of the code. So a second test of the same thing
// stands beside the first, where it is seen.
export function problems(root: string): string[] {
  const files = list(root, 'tests/**/*.test.ts')
  const gone = Object.keys(NAMED_BY_WHAT_THEY_SAY).filter((file) => !files.includes(file))
  return [
    ...stray(root),
    ...gone.map((file) => `${file}: is not there: take it off the list in tests/plugins/conventions/names.ts`),
    ...files.filter((file) => !(file in NAMED_BY_WHAT_THEY_SAY)).flatMap((file) => misnamed(root, file)),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Vitest passes by a file of any other name, and nobody would hear of it.
function stray(root: string): string[] {
  const inTests = list(root, 'tests/**/*.*').filter((file) => !NO_TEST.test(file) && !/\.(test|it)\.ts$/.test(file))
  const elsewhere = list(root, '{src,tooling}/**/*.{test,spec}.*', 'tests/{plugins,sim}/**/*.{test,spec}.*')
  return [...inTests, ...elsewhere].map(
    (file) => `${file}: never runs: a test is tests/<folder of the code>/Name.test.ts, what its files share Name.it.ts`,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misnamed(root: string, file: string): string[] {
  const place = placeOf(file)
  const [name] = file.split('/').slice(-1)
  if (![place, `${place}.ts`, `${place}.tsx`, `${place}.mjs`].some((one) => exists(root, one))) {
    return [`${file}: there is no ${place}: name ${name} after the file it tests, with the topic behind it`]
  }
  // an endpoint reaches a service, a builder reads a recorded answer, and a migration runs when a phone is opened
  if (/^tests\/(services|clients|models|entrypoints\/worker)\//.test(file)) return []
  // what several files of a folder make up is taken from its index
  const folder = place.split('/').slice(0, -1).join('/')
  const isTested = imports(root, file).some(
    ({ to }) => to.replace(/\.mjs$/, '') === place || to === folder || to.startsWith(`${place}/`),
  )
  if (isTested || place.endsWith('/index')) return []
  return [`${file}: does not import ${place}: call that file, or name the test after the one it calls`]
}

export const placeOf = (file: string): string =>
  file
    .replace(/^tests\/(?!tooling)/, 'src/')
    .replace(/^tests\//, '')
    .replace(/(\.[\w-]+)?\.test\.ts$|\.it\.ts$/, '')
