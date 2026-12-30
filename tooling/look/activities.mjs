import { WAY } from './sampleWay.mjs'

const DAY_MS = 86_400_000
const MINUTE_MS = 60_000
const METRES_PER_DEGREE = 111_320
const WALK_MS = 1.35

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Four weeks of walks, two runs and a ride.
export async function fillActivities(app) {
  const way = fixesOf(WAY)
  const faster = (times) => ({ ...way, t: way.t.map((t) => t / times) })
  await done(app, 16, part(way, 0.5))
  await done(app, 12, faster(2))
  await done(app, 9, part(way, 0.8))
  await done(app, 6, faster(3.4))
  await done(app, 4, part(way, 0.6))
  await done(app, 1, way)
  await done(app, 0, part(way, 0.7), 8)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Started and finished as the screen does it, so that the engine works out the rest.
async function done(app, ago, fixes, hour = 18) {
  const start = new Date(Date.now() - ago * DAY_MS)
  start.setHours(hour, 10, 0, 0)
  const date = new Date(start - start.getTimezoneOffset() * MINUTE_MS).toISOString().slice(0, 10)
  const { item } = await app.call('/activities/start', 'POST', { date, at: start.toISOString() })
  const at = new Date(start.getTime() + fixes.t.at(-1) * 1000).toISOString()
  const speed = fixes.t.map(() => null)
  await app.call(`/activities/${item.id}/finish`, 'POST', { at, fixes: { ...fixes, speed } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A place every 8 m along the way, as a phone records one, up a hill of 70 m and down again.
function fixesOf(way) {
  const track = { t: [], lat: [], lon: [], h: [], acc: [], air: [], after: [] }
  let gone = 0
  for (const [i, [lat, lon]] of way.entries()) {
    const [toLat, toLon] = way[i + 1] ?? [lat, lon]
    const east = METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180)
    const long = Math.hypot((toLat - lat) * METRES_PER_DEGREE, (toLon - lon) * east)
    for (let at = 0; at < long; at += 8) {
      const share = at / long
      track.t.push(Math.round((gone + at) / WALK_MS))
      track.acc.push(4)
      track.air.push(null)
      track.lat.push(lat + (toLat - lat) * share)
      track.lon.push(lon + (toLon - lon) * share)
      track.h.push(Math.round((45 + 35 * Math.sin((gone + at) / 600)) * 10) / 10)
    }
    gone += long
  }
  return track
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const part = (track, share) => {
  const until = Math.round(track.t.length * share)
  const lists = Object.entries(track).map(([key, value]) => [key, Array.isArray(value) ? value.slice(0, until) : value])
  return Object.fromEntries(lists)
}
