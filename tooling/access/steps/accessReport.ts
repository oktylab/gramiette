import { some } from '../../draw/steps/changesReport'
import type { AccessFinding } from './accessFindings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const accessReport = (findings: AccessFinding[]): string =>
  findings
    .map(({ rule, help, wayOut, place, shown, names }) =>
      [`${rule}: ${help}`, `  ${place}`, `  ${shown}`, `  to do: ${wayOut}`, `  on ${some(names)}`].join('\n'),
    )
    .join('\n\n')
