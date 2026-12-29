import type { Row } from '@/domain/dataFile'

const ID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g

// Ids also stand deep inside a row, in snapshots and the foods of a recipe.
export function swapIds(row: Row, moved: ReadonlyMap<string, string>): Row {
  const swap = (value: unknown): unknown => {
    if (typeof value === 'string') return value.replace(ID, (id) => moved.get(id) ?? id)
    if (Array.isArray(value)) return value.map(swap)
    return value && typeof value === 'object' ? inObject(value) : value
  }
  const inObject = (object: object): Row =>
    Object.fromEntries(Object.entries(object).map(([key, value]) => [key, swap(value)]))
  return inObject(row)
}
