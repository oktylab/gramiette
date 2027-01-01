import { imports, list, placeFile, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/ways.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Lazy: no ordinary import leads from src/app to what draws in src/frontend/services/map; a screen reaches it by import()',
  'Alone: maplibre-gl is taken by src/frontend/services/map only, but for its stylesheet',
  'No page: src/frontend/services/map holds no React and no texts',
  'Again: a source or a layer is put on a map by src/frontend/services/map/style/mapAddOnce.ts, which can do it twice',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    'src/app/page.tsx': "import '@/frontend/services/map/canvas/mapCanvas'\n",
    'src/frontend/services/map/canvas/mapCanvas.ts': '',
  },
  { 'src/frontend/utils/charts/chartEdge.ts': "import 'maplibre-gl'\n" },
  { 'src/frontend/services/map/line/mapLine.ts': "import 'react'\n" },
  { 'src/frontend/services/map/line/mapLine.ts': "export const add = (canvas) => canvas.addLayer({ id: 'line' })\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ADDS = 'src/frontend/services/map/style/mapAddOnce.ts'

const LIBRARY = 'node_modules/maplibre-gl'

const DRAWS = /^src\/frontend\/services\/map\/(areas|camera|canvas|ground|houses|line|style)\//

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/**/*.{ts,tsx}')
  return [
    ...files
      .filter((file) => !file.startsWith('src/frontend/services/map/'))
      .flatMap((file) =>
        imports(root, file)
          .filter(({ to }) => to === LIBRARY)
          .map(({ line }) => `${file}:${line}: maplibre-gl is for src/frontend/services/map only`),
      ),
    ...list(root, 'src/frontend/services/map/**/*.ts').flatMap((file) =>
      imports(root, file)
        .filter(({ to }) => /^(node_modules\/react|src\/shared\/i18n)/.test(to))
        .map(({ to, line }) => `${file}:${line}: takes ${to}: let the screen hand it over`),
    ),
    ...list(root, 'src/frontend/services/map/**/*.ts')
      .filter((file) => file !== ADDS)
      .flatMap((file) =>
        read(root, file)
          .split('\n')
          .flatMap((text, i) =>
            /\.add(Source|Layer)\(/.test(text)
              ? [`${file}:${i + 1}: comes twice after a new style: take addSourceOnce or addLayerOnce`]
              : [],
          ),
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
      if (DRAWS.test(next)) return [`${wayOf(from, next).join(' -> ')}: loads the map with the page: use import()`]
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
