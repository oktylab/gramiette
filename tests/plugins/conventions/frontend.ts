import ts from 'typescript'
import { imports, lineOf, list, nodesOf, parse, placeFile } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/frontend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Two users: a file at the root of src/frontend is used by two features, by the app, or by another file of the root',
  'Storage: only src/frontend/services/storage reads localStorage and sessionStorage',
  'Phone: only src/frontend/services/phone/phoneBridge.ts reads window.Capacitor',
  'Network: only a service of the front end or a client of the back end calls fetch',
  'Address: only src/frontend/services/navigation writes the history of the browser',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'src/frontend/utils/charts/chartEdge.ts': '',
    'src/frontend/features/today/utils/todayEdge.ts': "import '@/frontend/utils/charts/chartEdge'\n",
  },
  { 'src/frontend/utils/charts/chartEdge.ts': 'localStorage.clear()\n' },
  { 'src/frontend/utils/charts/chartEdge.ts': 'window.Capacitor\n' },
  { 'src/frontend/utils/charts/chartEdge.ts': "fetch('/api/v1/days')\n" },
  { 'src/frontend/utils/charts/chartEdge.ts': "window.history.pushState(null, '', '/')\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ALWAYS = /^src\/frontend\/(components\/(ui|charts)|services\/map|types|styles)\//

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ADDRESS = {
  may: /^src\/frontend\/services\/navigation\//,
  instead: 'open pages with src/frontend/services/navigation/navigationOpenPage.ts',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const OWNERS: Record<string, { may: RegExp; instead: string }> = {
  localStorage: { may: /^src\/frontend\/services\/storage\//, instead: 'keep it in a StorageStoredValue' },
  sessionStorage: { may: /^src\/frontend\/services\/storage\//, instead: 'keep it in a StorageStoredValue' },
  Capacitor: {
    may: /^src\/frontend\/(services\/phone\/phoneBridge\.ts|types\/window\.d\.ts)$/,
    instead: 'take the plugin from src/frontend/services/phone/phoneBridge.ts',
  },
  fetch: {
    may: /^src\/(frontend\/(services|types)|backend\/(clients|database|entrypoints))\//,
    instead: 'ask an endpoint, or give src/frontend/services the system for it',
  },
  pushState: ADDRESS,
  replaceState: ADDRESS,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const problems = (root: string): string[] => [...withOneUser(root), ...pastTheOwner(root)]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withOneUser(root: string): string[] {
  const users = new Map<string, Set<string>>()
  for (const file of list(root, 'src/{app,frontend}/**/*.{ts,tsx}')) {
    const place = /^src\/frontend\/features\/\w+/.exec(file)?.[0] ?? 'the root'
    for (const { to } of imports(root, file)) {
      const used = placeFile(root, to)
      if (used) users.set(used, (users.get(used) ?? new Set()).add(place))
    }
  }
  return list(root, 'src/frontend/{components,hooks,services,utils,schemas,config}/**/*.{ts,tsx}')
    .filter((file) => !ALWAYS.test(file))
    .flatMap((file) => {
      const [only, ...others] = users.get(file) ?? []
      if (!only || others.length || only === 'the root') return []
      return [`${file}: only ${only} uses it: move it there, until another feature needs it too`]
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pastTheOwner(root: string): string[] {
  return list(root, 'src/**/*.{ts,tsx}').flatMap((file) => {
    const source = parse(root, file)
    return nodesOf(source)
      .filter(ts.isIdentifier)
      .flatMap((name) => {
        const owner = Object.hasOwn(OWNERS, name.text) ? OWNERS[name.text] : undefined
        if (!owner || owner.may.test(file)) return []
        return [`${file}:${lineOf(source, name)}: ${name.text}: ${owner.instead}`]
      })
  })
}
