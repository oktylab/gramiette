import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as clientEdge from './clientEdge'
import * as docs from './docs'
import * as layers from './layers'
import * as migrations from './migrations'
import * as origins from './origins'
import * as suite from './suite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const CONVENTIONS: Record<string, { problems: (root: string) => string[] }> = {
  'AGENTS.md and docs/': docs,
  'The layers of the engine': layers,
  'What layouts and pages import': clientEdge,
  'src/models/migrations/': migrations,
  'NOTICE.md and the origin of code': origins,
  'tests/': suite,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function report(root = ROOT): string {
  return Object.entries(CONVENTIONS)
    .map(([name, { problems }]) => ({ name, found: problems(root) }))
    .filter(({ found }) => found.length > 0)
    .map(({ name, found }) => `${name}: ${found.length} to fix\n${found.map((one) => `  - ${one}`).join('\n')}`)
    .join('\n\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Vitest calls this once before the first test.
export default function setup(): void {
  const found = report()
  if (found) throw new Error(`the conventions stopped this run\n\n${found}\n`)
}
