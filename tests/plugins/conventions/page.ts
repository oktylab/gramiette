import { lineOf, list, nodesOf, parse } from './tree'
import ts from 'typescript'

export const guide = 'docs/guides/page.md'

export const rules = [
  'Storage: only src/page/storage reads localStorage and sessionStorage',
  'Phone: only src/page/native/bridge.ts reads window.Capacitor',
  'Network: only src/clients, src/page and the reader of the wiki files call fetch',
]

const OWNERS: Record<string, { may: RegExp; instead: string }> = {
  localStorage: { may: /^src\/page\/storage\//, instead: 'keep it in a StoredValue of src/page/storage' },
  sessionStorage: { may: /^src\/page\/storage\//, instead: 'keep it in a StoredValue of src/page/storage' },
  Capacitor: {
    may: /^src\/page\/(native\/bridge\.ts|window\.d\.ts)$/,
    instead: 'take the plugin from src/page/native/bridge.ts',
  },
  fetch: {
    may: /^src\/(clients\/|page\/|entrypoints\/|components\/wiki\/WikiFiles\.ts$)/,
    instead: 'ask an endpoint, or give src/page the system for it',
  },
}

export function problems(root: string): string[] {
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
