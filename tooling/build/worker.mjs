import { build } from 'esbuild'
import { copyFile, readFile } from 'node:fs/promises'
import path from 'node:path'
import { ROOT } from '../root.mjs'

const PGLITE = path.join(ROOT, 'node_modules/@electric-sql/pglite/dist')
// What the worker loads from beside itself, and its name in PGlite. Android's packaging would unpack a .gz and drop the
// ending, so the search extension has another one.
const BESIDE = {
  'pglite.wasm': 'pglite.wasm',
  'pglite.data': 'pglite.data',
  'initdb.wasm': 'initdb.wasm',
  'pg_trgm.bundle': 'pg_trgm.tar.gz',
}
// What a branch of PGlite imports that no worker takes. Any other module of Node is an error of the build.
const OF_NODE = ['fs', 'fs/promises', 'path', 'module', 'url', 'crypto']
export const WORKER_FILES = [...Object.keys(BESIDE), 'worker.js', 'mark.js']

// PGlite's store for folders is only for Node. It is loaded on demand there, but in one file its imports move to the
// top, where a browser refuses the whole worker.
const withoutNodeFolders = {
  name: 'without-node-folders',
  setup({ onResolve, onLoad }) {
    const namespace = 'nothing'
    onResolve({ filter: /\/nodefs\.js$/ }, ({ path: file }) => ({ path: file, namespace }))
    onLoad({ filter: /./, namespace }, () => ({
      contents: `export class NodeFS { constructor() { throw new Error('there are no Node folders on a phone') } }`,
    }))
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function bundleWorker(folder) {
  const { version } = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'))
  const { metafile } = await build({
    entryPoints: [path.join(ROOT, 'src/entrypoints/worker/worker.ts')],
    outfile: path.join(folder, 'worker.js'),
    tsconfig: path.join(ROOT, 'tsconfig.json'),
    ...{ platform: 'browser', format: 'esm', target: 'chrome117' },
    ...{ bundle: true, minify: true, legalComments: 'none', metafile: true, logLevel: 'info' },
    external: ['node:*', ...OF_NODE],
    plugins: [withoutNodeFolders],
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_APP_VERSION': JSON.stringify(version),
    },
  })
  const refused = nodeImports(metafile)
  if (refused.length) throw new Error(`a browser cannot start this worker:\n  ${refused.join('\n  ')}`)
  await bundleMark(folder)
  await Promise.all(
    Object.entries(BESIDE).map(([name, theirs]) => copyFile(path.join(PGLITE, theirs), path.join(folder, name))),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What moves on the first screen, before anything else is there: small, and an old kind of worker, which starts sooner.
function bundleMark(folder) {
  return build({
    entryPoints: [path.join(ROOT, 'src/entrypoints/mark/mark.ts')],
    outfile: path.join(folder, 'mark.js'),
    tsconfig: path.join(ROOT, 'tsconfig.json'),
    ...{ platform: 'browser', format: 'iife', target: 'chrome117' },
    ...{ bundle: true, minify: true, legalComments: 'none', logLevel: 'info' },
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Those at the top of the file, which run at once. An import of ours that only brings types counts as external too, and
// is not in the file at all.
function nodeImports({ inputs }) {
  const isOfNode = ({ external, kind, path: name }) =>
    external && kind === 'import-statement' && (name.startsWith('node:') || OF_NODE.includes(name))
  return Object.entries(inputs).flatMap(([file, { imports }]) =>
    imports.filter(isOfNode).map(({ path: name }) => `${file} imports ${name}`),
  )
}
