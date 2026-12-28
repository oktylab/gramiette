import { imports, list } from './tree'

interface Layer {
  /** besides itself and what lies below every layer (core, domain, config) */
  may: string[]
  fix: string
}

interface Package {
  /** where it may be used at run time */
  in: RegExp
  fix: string
}

// Calls go one way, down this list.
const LAYERS: Partial<Record<string, Layer>> = {
  entrypoints: { may: ['services', 'contracts'], fix: 'let a service do it and call that' },
  services: {
    may: ['repositories', 'clients', 'rules', 'contracts', 'models'],
    fix: 'a service talks to repositories, clients and rules, never to an entrypoint',
  },
  repositories: {
    may: ['models', 'rules', 'contracts'],
    fix: 'a repository only holds queries: move the work up into a service',
  },
  clients: { may: ['contracts', 'rules'], fix: 'pass in what the client needs' },
  rules: { may: ['contracts'], fix: 'a rule is pure: pass the data in' },
  contracts: { may: ['rules', 'models'], fix: 'a schema describes a shape and does nothing' },
  models: { may: [], fix: 'a table file knows no other layer' },
}

const PACKAGES: Partial<Record<string, Package>> = {
  'drizzle-orm': {
    in: /^src\/(models|repositories|entrypoints\/worker)\//,
    fix: 'queries and table columns belong in a repository: ask it',
  },
  '@electric-sql/pglite': { in: /^src\/(entrypoints\/worker|models)\//, fix: 'only the worker opens the database' },
  react: { in: /^src\/(app|components|features|page)\//, fix: 'the engine knows nothing of the screens' },
}

const SCREENS = ['app', 'components', 'features', 'page']
const BEHIND_THE_API = ['entrypoints', 'services', 'repositories', 'clients', 'models']

// It reads the phone's files itself, because no service exists before the database does.
const OPENS_THE_DATABASE = /^src\/entrypoints\/worker\//

const folderOf = (file: string): string => file.split('/').at(1) ?? ''

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The layers of `docs/decisions/0001-layers-like-a-backend.md`. A type may come from anywhere: at run time it is gone.
export function problems(root: string): string[] {
  return list(root, 'src/**/*.{ts,tsx}').flatMap((file) =>
    imports(root, file)
      .filter(({ type }) => !type)
      .flatMap(({ to, line }) => faultOf(file, to).map((fault) => `${file}:${line}: ${fault}`)),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function faultOf(file: string, to: string): string[] {
  if (to.startsWith('node_modules/')) return packageFault(file, to)
  if (!to.startsWith('src/')) return []
  const from = folderOf(file)
  const target = folderOf(to)
  if (SCREENS.includes(from)) {
    if (!BEHIND_THE_API.includes(target)) return []
    return [`a screen may not import ${to}: ask through src/page/api, or import only its type`]
  }
  const layer = LAYERS[from]
  if (!layer || target === from) return []
  if (SCREENS.includes(target)) return [`the engine may not import a screen (${to})`]
  if (OPENS_THE_DATABASE.test(file)) return []
  const isAllowed = !LAYERS[target] || layer.may.includes(target)
  return isAllowed ? [] : [`${from}/ may not import ${to}: ${layer.fix}`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function packageFault(file: string, to: string): string[] {
  const name = /^node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(to)?.at(1) ?? ''
  const rule = PACKAGES[name]
  return !rule || rule.in.test(file) ? [] : [`${name} may not be used here: ${rule.fix}`]
}
