import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as addresses from './addresses'
import * as api from './api'
import * as circles from './circles'
import * as clientEdge from './clientEdge'
import * as columns from './columns'
import * as commands from './commands'
import * as copies from './copies'
import * as copied from './copied'
import * as docs from './docs'
import * as doors from './doors'
import * as emojis from './emojis'
import * as enums from './enums'
import * as expected from './expected'
import * as features from './features'
import * as fixtures from './fixtures'
import * as frontend from './frontend'
import * as generated from './generated'
import * as helpers from './helpers'
import * as kinds from './kinds'
import * as lasting from './lasting'
import * as layout from './layout'
import * as levels from './levels'
import * as looks from './looks'
import * as map from './map'
import * as migrations from './migrations'
import * as models from './models'
import * as names from './names'
import * as numbers from './numbers'
import * as opened from './opened'
import * as origins from './origins'
import * as ownEndpoint from './ownEndpoint'
import * as places from './places'
import * as proof from './proof'
import * as owned from './owned'
import * as parts from './parts'
import * as pure from './pure'
import * as queries from './queries'
import * as repositories from './repositories'
import * as separators from './separators'
import * as services from './services'
import * as shared from './shared'
import * as shape from './shape'
import * as stylesheet from './stylesheet'
import * as suite from './suite'
import * as tooling from './tooling'
import * as untested from './untested'
import * as wikiPages from './wikiPages'
import * as verbs from './verbs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Convention {
  guide: string
  rules: string[]
  broken: Record<string, string>[]
  problems: (root: string) => string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const AFTER_A_RUN: Record<string, Convention> = { opened }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const CONVENTIONS: Record<string, Convention> = {
  addresses,
  api,
  circles,
  clientEdge,
  columns,
  commands,
  copies,
  copied,
  docs,
  doors,
  emojis,
  enums,
  expected,
  features,
  fixtures,
  frontend,
  generated,
  helpers,
  kinds,
  lasting,
  layout,
  levels,
  looks,
  map,
  migrations,
  models,
  names,
  numbers,
  origins,
  ownEndpoint,
  places,
  proof,
  owned,
  parts,
  pure,
  queries,
  repositories,
  separators,
  services,
  shared,
  shape,
  stylesheet,
  suite,
  tooling,
  untested,
  wikiPages,
  verbs,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function report(root = ROOT): string {
  return Object.entries(CONVENTIONS)
    .map(([name, { guide, problems }]) => ({ name, guide, found: problems(root) }))
    .filter(({ found }) => found.length > 0)
    .map(
      ({ name, guide, found }) =>
        `${name}: ${found.length} to fix, ${guide} says why\n${found.map((one) => `  - ${one}`).join('\n')}`,
    )
    .join('\n\n')
}
