import type { FileRow } from '@/backend/schemas/profile/dataFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function swapIds(row: FileRow, moved: ReadonlyMap<string, string>): FileRow {
  const swap = (value: unknown): unknown => {
    if (typeof value === 'string')
      return value.replace(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (id) => moved.get(id) ?? id)
    if (Array.isArray(value)) return value.map(swap)
    return value && typeof value === 'object' ? inObject(value) : value
  }
  const inObject = (object: object): FileRow =>
    Object.fromEntries(Object.entries(object).map(([key, value]) => [key, swap(value)]))
  return inObject(row)
}
