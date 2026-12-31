import { MAP_FINE, type MapFine } from '@/frontend/config/map/mapFine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fine(over: Partial<MapFine> = {}): MapFine {
  const plain = Object.fromEntries(Object.entries(MAP_FINE).map(([key, { first }]) => [key, structuredClone(first)]))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- it has every key of MAP_FINE
  return { ...plain, ...over } as MapFine
}
