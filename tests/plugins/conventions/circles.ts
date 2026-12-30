import { imports, list, placeFile } from './tree'

export const guide = 'docs/guides/code.md'

export const rules = ['Circles: no files import each other in a circle, types aside']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const graph = new Map(list(root, 'src/**/*.{ts,tsx}').map((file) => [file, neighbours(root, file)]))
  const done = new Set<string>()
  const found: string[] = []
  const walk = (file: string, way: string[]): void => {
    const start = way.indexOf(file)
    if (start >= 0) found.push([...way.slice(start), file].join(' -> '))
    if (start >= 0 || done.has(file)) return
    for (const next of graph.get(file) ?? []) walk(next, [...way, file])
    done.add(file)
  }
  for (const file of graph.keys()) walk(file, [])
  return found.map((circle) => `${circle}: these import each other in a circle: move what both need below them`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function neighbours(root: string, file: string): string[] {
  return imports(root, file)
    .filter(({ type, isLazy }) => !type && !isLazy)
    .flatMap(({ to }) => placeFile(root, to) ?? [])
}
