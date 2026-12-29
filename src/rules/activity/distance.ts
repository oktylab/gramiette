// The mean radius of the earth in metres.
const EARTH = 6_371_009

export interface Place {
  lat: number
  lon: number
}

const inRadians = (degrees: number): number => (degrees * Math.PI) / 180

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In metres, along the surface of a ball: off by half a percent at most.
export function metresBetween(from: Place, to: Place): number {
  const north = Math.sin(inRadians(to.lat - from.lat) / 2)
  const east = Math.sin(inRadians(to.lon - from.lon) / 2)
  const share = north * north + Math.cos(inRadians(from.lat)) * Math.cos(inRadians(to.lat)) * east * east
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(share)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The metres gone at each place of a line. A break adds none.
export function metresAlong({ lat, lon, after }: { lat: number[]; lon: number[]; after: number[] }): number[] {
  const breaks = new Set(after)
  const along: number[] = []
  for (const [i, north] of lat.entries()) {
    const gone = along[i - 1]
    if (gone === undefined) along.push(0)
    else {
      const before = { lat: lat[i - 1] ?? 0, lon: lon[i - 1] ?? 0 }
      along.push(gone + (breaks.has(i) ? 0 : metresBetween(before, { lat: north, lon: lon[i] ?? 0 })))
    }
  }
  return along
}
