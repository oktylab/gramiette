import { MAP_FINE, type MapFine } from '@/config/mapFine'

const PLAIN = Object.fromEntries(Object.entries(MAP_FINE).map(([key, { first }]) => [key, first]))

// eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- it has every key of MAP_FINE
export const fine = (over: Partial<MapFine> = {}): MapFine => Object.assign(structuredClone(PLAIN), over) as MapFine
