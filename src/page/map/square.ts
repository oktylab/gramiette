// Of the whole earth along the equator, in metres.
const AROUND_M = 40_075_016

export interface Square {
  z: number
  x: number
  y: number
}

export const tileUrl = (url: string, { z, x, y }: Square): string =>
  url.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))

export function metresAcross({ z, y }: Square): number {
  const middle = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / 2 ** z)))
  return (AROUND_M * Math.cos(middle)) / 2 ** z
}
