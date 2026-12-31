import { CiqualFood } from '../schemas/ciqualFood'
import { CIQUAL } from '../config/ciqual'
import { groupIn, readValues } from './columns'
import type { ReadFood } from './packedTable'
import { tableFood } from './tableFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const readCiqual: ReadFood = (raw) => {
  const { code, fr, en, group, icon, values } = CiqualFood.parse(raw)
  const read = readValues(CIQUAL.columns, values)
  if (read.nutrients.energy === undefined || !fr) return null
  return tableFood('ciqual', read, {
    sourceId: code,
    name: fr,
    names: { fr, ...(en ? { en } : {}) },
    category: groupIn('ciqual', CIQUAL.groups, group),
    icon,
    language: 'fr',
    sourceUpdatedAt: new Date(CIQUAL.published),
  })
}
