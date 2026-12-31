import { build, type BuildOptions, type Metafile, type Plugin } from 'esbuild'
import { copyFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { PATHS } from '../../system/config/paths'
import { Fault } from '../../system/tools/Fault'
import { inRoot, readText, writeWhole } from '../../system/tools/files'
import { WORKER } from '../config/worker'
import { placeInEngine } from './engineFolder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function buildWorker(): Promise<void> {
  await placeInEngine(async (folder) => {
    const sources = await bundleWorker(folder)
    await build(settingsFor(WORKER.markEntry, path.join(folder, 'mark.js'), 'iife'))
    for (const [name, theirs] of Object.entries(WORKER.beside))
      copyFileSync(inRoot('node_modules/@electric-sql/pglite/dist', theirs), path.join(folder, name))
    writeWhole(PATHS.workerSources, JSON.stringify(sources, null, 2))
  })
  console.log(`worker: ${(statSync(inRoot(PATHS.engine, 'worker.js')).size / 1e6).toFixed(1)} MB`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function bundleWorker(folder: string): Promise<string[]> {
  const { version } = z.object({ version: z.string() }).parse(JSON.parse(readText('package.json')))
  const { metafile } = await build({
    ...settingsFor(WORKER.entry, path.join(folder, 'worker.js'), 'esm'),
    metafile: true,
    external: ['node:*', ...WORKER.ofNode],
    plugins: [withoutNodeFolders()],
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_APP_VERSION': JSON.stringify(version),
    },
  })
  const refused = nodeImports(metafile)
  if (refused.length)
    throw new Fault(
      `A browser cannot start this worker:\n  ${refused.join('\n  ')}`,
      'Import something that runs in a browser there.',
    )
  return Object.keys(metafile.inputs).filter((file) => file.startsWith('src/'))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function settingsFor(entry: string, outfile: string, format: 'esm' | 'iife'): BuildOptions {
  return {
    absWorkingDir: inRoot(),
    entryPoints: [inRoot(entry)],
    outfile,
    format,
    tsconfig: inRoot('tsconfig.json'),
    platform: 'browser',
    target: 'chrome117',
    bundle: true,
    minify: true,
    legalComments: 'none',
    logLevel: 'info',
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const withoutNodeFolders = (): Plugin => ({
  name: 'without-node-folders',
  setup(build) {
    build.onResolve({ filter: /\/nodefs\.js$/ }, ({ path: file }) => ({ path: file, namespace: 'nothing' }))
    build.onLoad({ filter: /./, namespace: 'nothing' }, () => ({
      contents: `export class NodeFS { constructor() { throw new Error('there are no Node folders on a phone') } }`,
    }))
  },
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nodeImports({ inputs }: Metafile): string[] {
  return Object.entries(inputs).flatMap(([file, { imports }]) =>
    imports
      .filter(({ external, kind }) => external && kind === 'import-statement')
      .filter(({ path: name }) => name.startsWith('node:') || WORKER.ofNode.includes(name))
      .map(({ path: name }) => `${file} imports ${name}`),
  )
}
