import { WAY } from './sampleWay.mjs'

const DAY_MS = 86_400_000
const MINUTE_MS = 60_000
const METRES_PER_DEGREE = 111_320
const WALK_MS = 1.35
const LEGS = [
  { at: 0, kmh: 5, slope: 0 },
  { at: 300, kmh: 9, slope: 1 },
  { at: 1080, kmh: 10.5, slope: 2 },
  { at: 1500, kmh: 5.5, slope: 0 },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Four weeks with something of every kind, so that each picture has a last time to compare with.
export async function fillActivities(app) {
  const walk = fixesOf(WAY)
  for (const [ago, share] of [
    [16, 0.5],
    [9, 0.8],
    [4, 0.6],
    [1, 1],
  ])
    await route(app, ago, 'walk', part(walk, share))
  await route(app, 12, 'run', { ...walk, t: walk.t.map((t) => Math.round(t / 2)) })
  for (const [back, ago] of [2, 7, 14].entries()) await done(app, ago, 'gym', { seconds: 2900, detail: gym(back) })
  await done(app, 6, 'pushups', { seconds: 480, detail: { way: 'reps', v: 1, sets: [20, 16, 14] } })
  await done(app, 3, 'pushups', { seconds: 540, detail: { way: 'reps', v: 1, sets: [22, 18, 15, 12] } })
  await done(app, 11, 'rope', { seconds: 700, detail: { way: 'rounds', v: 1, rounds: [110, 102, 90] } })
  await done(app, 5, 'rope', { seconds: 900, detail: { way: 'rounds', v: 1, rounds: [124, 131, 95, 88] } })
  await done(app, 15, 'swim', { seconds: 1700, detail: { way: 'pool', v: 1, poolM: 25, lengths: 32 } })
  await done(app, 8, 'swim', { seconds: 1980, detail: { way: 'pool', v: 1, poolM: 25, lengths: 40 } })
  await done(app, 10, 'treadmill', { seconds: 1800, detail: { way: 'mill', v: 1, legs: LEGS } })
}

const route = (app, ago, kind, { speed = [], ...fixes }) =>
  done(app, ago, kind, { seconds: fixes.t.at(-1), fixes: { ...fixes, speed: fixes.t.map((_, i) => speed[i] ?? null) } })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Started, counted and finished as the screen does it, so that the engine works out the rest.
async function done(app, ago, kind, { seconds, detail, fixes }) {
  const start = new Date(Date.now() - ago * DAY_MS)
  start.setHours(18, 10, 0, 0)
  const date = new Date(start - start.getTimezoneOffset() * MINUTE_MS).toISOString().slice(0, 10)
  const { item } = await app.call('/activities/start', 'POST', { kind, date, at: start.toISOString() })
  if (detail) await app.call(`/activities/${item.id}`, 'PATCH', { detail })
  const at = new Date(start.getTime() + seconds * 1000).toISOString()
  await app.call(`/activities/${item.id}/finish`, 'POST', { at, ...(fixes && { fixes }) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two and a half kilos less each time further back.
function gym(back) {
  const sets = (kg, ...times) => times.map((count) => ({ kg: kg && kg - back * 2.5, times: count }))
  return {
    way: 'gym',
    v: 1,
    exercises: [
      { id: 'squat', sets: sets(80, 8, 8, 7) },
      { id: 'benchPress', sets: sets(60, 10, 8, 8) },
      { id: 'barbellRow', sets: sets(50, 10, 10, 9) },
      { id: 'pullUp', sets: sets(0, 8, 6 - back) },
    ],
  }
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
