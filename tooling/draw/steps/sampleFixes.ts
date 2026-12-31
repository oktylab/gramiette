import { WALK } from '../config/samples'
import { SAMPLE_WAY } from '../config/sampleWay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Fixes {
  t: number[]
  lat: number[]
  lon: number[]
  h: number[]
  acc: number[]
  air: null[]
  after: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sampleFixes(): Fixes {
  const fixes: Fixes = { t: [], lat: [], lon: [], h: [], acc: [], air: [], after: [] }
  let gone = 0
  for (const [i, [lat, lon]] of SAMPLE_WAY.entries()) {
    const [toLat, toLon] = SAMPLE_WAY[i + 1] ?? [lat, lon]
    const long = metresBetween([lat, lon], [toLat, toLon])
    for (let at = 0; at < long; at += WALK.metresBetweenFixes) {
      fixes.t.push(Math.round((gone + at) / WALK.metresPerSecond))
      fixes.lat.push(lat + ((toLat - lat) * at) / long)
      fixes.lon.push(lon + ((toLon - lon) * at) / long)
      fixes.h.push(Math.round((45 + 35 * Math.sin((gone + at) / 600)) * 10) / 10)
      fixes.acc.push(4)
      fixes.air.push(null)
    }
    gone += long
  }
  return fixes
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function metresBetween([lat, lon]: [number, number], [toLat, toLon]: [number, number]): number {
  const east = WALK.metresPerDegree * Math.cos((lat * Math.PI) / 180)
  return Math.hypot((toLat - lat) * WALK.metresPerDegree, (toLon - lon) * east)
}
