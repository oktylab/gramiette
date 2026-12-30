import { imports, list, placeFile } from './tree'

export const guide = 'docs/guides/components.md'

export const rules = ['Shared: a part of a family is used by two features, by another family, or by the app itself']

const ALWAYS = /^src\/components\/(ui|charts|shell)\//

export function problems(root: string): string[] {
  const users = new Map<string, Set<string>>()
  for (const file of list(root, 'src/**/*.{ts,tsx}')) {
    const place = /^src\/features\/\w+/.exec(file)?.[0] ?? 'the app'
    for (const { to } of imports(root, file)) {
      const used = placeFile(root, to)
      if (used) users.set(used, (users.get(used) ?? new Set()).add(place))
    }
  }
  return list(root, 'src/components/**/*.{ts,tsx}')
    .filter((file) => !ALWAYS.test(file) && !/\/messages\.ts$/.test(file))
    .flatMap((file) => {
      const [only, ...others] = users.get(file) ?? []
      if (!only || others.length || only === 'the app') return []
      return [`${file}: only ${only} uses it: move it there, until another feature needs it too`]
    })
}
