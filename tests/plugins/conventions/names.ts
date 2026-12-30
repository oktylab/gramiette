import { exists, imports, list } from './tree'

export const guide = 'docs/guides/tests.md'

export const rules = [
  'Same place: a test is named after the file it tests, with a topic behind it',
  'Runs: no test stands where vitest does not look',
]

const NO_TEST = /^tests\/(plugins\/|sim\/|setup\.ts$|tooling\/eslint\/(ruleTester|rules\.d)\.ts$)/

const NAMED_BY_WHAT_THEY_SAY: Record<string, string> = {
  'tests/app/designTokens.test.ts': 'reads the stylesheets, which are several files',
  'tests/services/analytics/yearOfEntries.test.ts': 'opens every screen on a year of entries, to time them',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  if (/^tests\/(services|clients|models|entrypoints\/worker)\//.test(file)) return []
  const isTested = imports(root, file).some(
    ({ to }) => to.replace(/\.(mjs|const)$/, '') === place || place.startsWith(`${to}/`) || to.startsWith(`${place}/`),
  )
  if (isTested || place.endsWith('/index')) return []
  return [`${file}: does not import ${place}: call that file, or name the test after the one it calls`]
}

export const placeOf = (file: string): string =>
  file
    .replace(/^tests\/(?!tooling)/, 'src/')
    .replace(/^tests\//, '')
    .replace(/(\.[\w-]+)?\.test\.ts$|\.it\.ts$/, '')
