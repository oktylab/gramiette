import { imports, list, placeFile } from './tree'

export const guide = 'docs/guides/map.md'

export const rules = [
  'Lazy: no ordinary import leads from src/app to src/map or to maplibre-gl; a screen reaches the map by import()',
  'Alone: maplibre-gl is taken by src/map only, but for its stylesheet',
  'No page: src/map holds no React and no texts',
]

const LIBRARY = 'node_modules/maplibre-gl'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/**/*.{ts,tsx}')
  return [
    ...files
      .filter((file) => !file.startsWith('src/map/'))
      .flatMap((file) =>
        imports(root, file)
          .filter(({ to }) => to === LIBRARY)
          .map(({ line }) => `${file}:${line}: maplibre-gl is for src/map only`),
      ),
    ...list(root, 'src/map/**/*.ts').flatMap((file) =>
      imports(root, file)
        .filter(({ to }) => /^(node_modules\/react|src\/i18n)/.test(to))
        .map(({ to, line }) => `${file}:${line}: takes ${to}: let the screen hand it over`),
    ),
    ...waysTo(root),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waysTo(root: string): string[] {
  const from = new Map<string, string>()
  const open = list(root, 'src/app/**/*.{ts,tsx}')
  for (const file of open) from.set(file, '')
  for (const file of open) {
    for (const { to, type, isLazy } of imports(root, file)) {
      const next = placeFile(root, to)
      if (type || isLazy || !next || from.has(next)) continue
      from.set(next, file)
      if (next.startsWith('src/map/'))
        return [`${wayOf(from, next).join(' -> ')}: loads the map with the page: use import()`]
      open.push(next)
    }
  }
  return []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wayOf(from: Map<string, string>, file: string): string[] {
  const before = from.get(file)
  return before ? [...wayOf(from, before), file] : [file]
}
