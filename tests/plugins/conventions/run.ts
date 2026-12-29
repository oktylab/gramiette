import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as clientEdge from './clientEdge'
import * as docs from './docs'
import * as expected from './expected'
import * as folders from './folders'
import * as helpers from './helpers'
import * as kinds from './kinds'
import * as layout from './layout'
import * as migrations from './migrations'
import * as names from './names'
import * as origins from './origins'
import * as shape from './shape'
import * as suite from './suite'
import * as fixtures from './fixtures'
import * as ownEndpoint from './ownEndpoint'
import * as untested from './untested'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

export const CONVENTIONS: Record<string, { problems: (root: string) => string[] }> = {
  'AGENTS.md and docs/': docs,
  'What layouts and pages import': clientEdge,
  'Folders of screens': folders,
  'src/models/migrations/': migrations,
  'NOTICE.md and the origin of code': origins,
  'tests/': suite,
  'Kinds of test': kinds,
  'Names of tests': names,
  'Layout of tests': layout,
  'What tests share': fixtures,
  'What a test of a service asks': ownEndpoint,
  'Calculations no test reaches': untested,
  'What a test expects': expected,
  'Helpers of tests': helpers,
  'Length of tests': shape,
}

export function report(root = ROOT): string {
  return Object.entries(CONVENTIONS)
    .map(([name, { problems }]) => ({ name, found: problems(root) }))
    .filter(({ found }) => found.length > 0)
    .map(({ name, found }) => `${name}: ${found.length} to fix\n${found.map((one) => `  - ${one}`).join('\n')}`)
    .join('\n\n')
}
