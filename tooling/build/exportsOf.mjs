import { build } from 'esbuild'
import path from 'node:path'
import { ROOT } from '../root.mjs'

// What a file of the app exports, so that a script of plain Node needs no copy of it.
export async function exportsOf(file) {
  const { outputFiles } = await build({
    entryPoints: [path.join(ROOT, file)],
    tsconfig: path.join(ROOT, 'tsconfig.json'),
    ...{ bundle: true, write: false, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'] },
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
}
