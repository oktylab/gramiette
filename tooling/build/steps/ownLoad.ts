import { build, type Metafile } from 'esbuild'
import { ROOT } from '../../system/config/paths'
import { FIRST_LOAD } from '../config/firstLoad'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface OwnLoad {
  bytes: number
  parts: Map<string, number>
  wayTo: (part: string) => string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function ownLoad(root = ROOT): Promise<OwnLoad> {
  const { metafile } = await build({
    stdin: {
      contents: FIRST_LOAD.entries.map((file) => `import ${JSON.stringify(`./${file}`)}`).join('\n'),
      resolveDir: root,
    },
    absWorkingDir: root,
    tsconfig: `${root}/tsconfig.json`,
    outdir: 'nowhere',
    write: false,
    metafile: true,
    bundle: true,
    splitting: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    external: [...FIRST_LOAD.weighedByNext],
  })
  const parts = partsOf(metafile)
  return {
    bytes: [...parts.values()].reduce((sum, bytes) => sum + bytes, 0),
    parts,
    wayTo: (part) => wayTo(part, metafile),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partsOf({ outputs }: Metafile): Map<string, number> {
  const parts = new Map<string, number>()
  const wanted = Object.keys(outputs).filter((name) => outputs[name]?.entryPoint === '<stdin>')
  for (const name of wanted) {
    const { imports, inputs } = outputs[name] ?? { imports: [], inputs: {} }
    for (const { path, kind } of imports)
      if (kind === 'import-statement' && path in outputs && !wanted.includes(path)) wanted.push(path)
    for (const [file, { bytesInOutput }] of Object.entries(inputs))
      if (bytesInOutput) parts.set(partOf(file), (parts.get(partOf(file)) ?? 0) + bytesInOutput)
  }
  return parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wayTo(part: string, { inputs }: Metafile): string[] {
  const ways: string[][] = [['<stdin>']]
  const seen = new Set<string>()
  for (const way of ways) {
    const file = way.at(-1) ?? ''
    if (partOf(file) === part) return way.slice(1)
    for (const { path, kind } of inputs[file]?.imports ?? []) {
      if (kind === 'dynamic-import' || seen.has(path)) continue
      seen.add(path)
      ways.push([...way, path])
    }
  }
  return []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const partOf = (file: string): string => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(file)?.[1] ?? file
