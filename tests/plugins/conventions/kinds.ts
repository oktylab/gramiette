import layers from '../../../tooling/eslint/layers.json'
import { imports, list } from './tree'

export const guide = 'docs/guides/tests.md'

export const rules = ['Imports: a test takes only what its kind of test has to do with, SQL included']

type Kind = 'app' | 'function' | 'boundary'

const LAYERS: Record<string, string[]> = layers

const TABLES = ['models', 'entrypoints/worker']

const DATABASE = /^node_modules\/(drizzle-orm|@electric-sql)\b/

const BOUNDARY = ['clients', 'models', 'entrypoints/worker', 'page/native', 'tooling']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'tests/**/*.test.ts').flatMap((file) => {
    const kind = kindOf(file)
    const layer = layerOf(file)
    const may = kind === 'app' ? ['contracts', 'domain'] : [layer, 'contracts', ...(LAYERS[layer] ?? [])]
    return imports(root, file)
      .filter(({ to, type }) => !type && !isAllowed(to, may))
      .map(({ to, line }) => `${file}:${line}: imports ${to}: ${wayOut(kind, layer, to)}`)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOf(file: string): Kind {
  if (file.startsWith('tests/services/')) return 'app'
  return BOUNDARY.some((folder) => file.startsWith(`tests/${folder}/`)) ? 'boundary' : 'function'
}

const layerOf = (file: string): string =>
  Object.keys(LAYERS).find((layer) => file.startsWith(`tests/${layer}/`)) ?? 'tooling'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isAllowed(to: string, may: string[]): boolean {
  if (DATABASE.test(to)) return may.some((layer) => TABLES.includes(layer))
  return !to.startsWith('src/') || may.some((layer) => to === `src/${layer}` || to.startsWith(`src/${layer}/`))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wayOut(kind: Kind, layer: string, to: string): string {
  if (DATABASE.test(to)) return 'ask the app what it kept, or put rows in with phoneWith() of tests/plugins/rawRows.ts'
  if (kind === 'app') return 'a test of the app asks its endpoints, with the app of tests/plugins/it.ts'
  return `a test of src/${layer} sees what src/${layer} may see, and the contracts: pass a value in, or test it where both are known`
}
