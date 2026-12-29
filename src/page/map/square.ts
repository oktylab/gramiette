import type { Place } from '@/rules/activity/distance'

// Of the whole earth along the equator, in metres.
const AROUND_M = 40_075_016

export interface Square {
  z: number
  x: number
  y: number
}

export const tileUrl = (url: string, { z, x, y }: Square): string =>
  url.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function metresAcross({ z, y }: Square): number {
  const middle = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / 2 ** z)))
  return (AROUND_M * Math.cos(middle)) / 2 ** z
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The square of a zoom that a place lies in; `exact`, with how far into it.
export function squareAt({ lat, lon }: Place, z: number, how: 'whole' | 'exact' = 'whole'): Square {
  const sin = Math.sin((lat * Math.PI) / 180)
  const x = ((lon + 180) / 360) * 2 ** z
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * 2 ** z
  return how === 'exact' ? { z, x, y } : { z, x: Math.floor(x), y: Math.floor(y) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where a corner of a tile lies, in shares of the tile.
export function placeIn({ z, x, y }: Square, right: number, down: number): Place {
  const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + down)) / 2 ** z)))
  return { lat: (lat * 180) / Math.PI, lon: ((x + right) / 2 ** z) * 360 - 180 }
}
