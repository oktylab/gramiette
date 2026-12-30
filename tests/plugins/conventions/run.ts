import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as api from './api'
import * as circles from './circles'
import * as clientEdge from './clientEdge'
import * as components from './components'
import * as docs from './docs'
import * as expected from './expected'
import * as features from './features'
import * as fixtures from './fixtures'
import * as helpers from './helpers'
import * as kinds from './kinds'
import * as layout from './layout'
import * as map from './map'
import * as migrations from './migrations'
import * as models from './models'
import * as names from './names'
import * as numbers from './numbers'
import * as origins from './origins'
import * as ownEndpoint from './ownEndpoint'
import * as page from './page'
import * as places from './places'
import * as repositories from './repositories'
import * as rules from './rules'
import * as services from './services'
import * as shape from './shape'
import * as styles from './styles'
import * as suite from './suite'
import * as untested from './untested'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

interface Convention {
  guide: string
  rules: string[]
  problems: (root: string) => string[]
}

export const CONVENTIONS: Record<string, Convention> = {
  api,
  circles,
  clientEdge,
  components,
  docs,
  expected,
  features,
  fixtures,
  helpers,
  kinds,
  layout,
  map,
  migrations,
  models,
  names,
  numbers,
  origins,
  ownEndpoint,
  page,
  places,
  repositories,
  rules,
  services,
  shape,
  styles,
  suite,
  untested,
}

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
