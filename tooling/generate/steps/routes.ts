import { globSync } from 'node:fs'
import path from 'node:path'
import { PATHS } from '../../system/config/paths'
import type { GeneratedFile } from './generated'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function routesFile(root: string): GeneratedFile {
  const groups = globSync('**/*.ts', { cwd: path.join(root, PATHS.routes) })
    .map((file) => `${PATHS.routes}/${file.split(path.sep).join('/')}`)
    .sort()
    .map((file) => ({ name: path.basename(file, '.ts'), from: file.slice('src/'.length, -'.ts'.length) }))
    .sort((a, b) => (a.name < b.name ? -1 : 1))
  const lines = [
    ...groups.map(({ name, from }) => `import ${name} from '@/${from}'`),
    "import type { RouteGroup } from './routeGroup'",
    '',
    '/'.repeat(120),
    '/'.repeat(120),
    `export const GROUPS: RouteGroup[] = [${groups.map(({ name }) => name).join(', ')}]`,
    '',
  ]
  return { file: 'src/backend/entrypoints/api/http/routes.gen.ts', content: lines.join('\n') }
}
