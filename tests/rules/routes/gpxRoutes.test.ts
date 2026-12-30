import { describe, expect, it as base } from 'vitest'
import { gpxOf } from '@/rules/routes/gpxOf'
import { gpxRoutes } from '@/rules/routes/gpxRoutes'

/** `file(tracks)`: a .gpx file with them */
const it = base.extend(
  'file',
  () =>
    (tracks: string): string =>
      `<?xml version="1.0"?><gpx version="1.1" creator="x"><metadata><time>2020-01-01T00:00:00Z</time></metadata>${tracks}</gpx>`,
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('gpxRoutes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads each track, with a break between its pieces', ({ file }) => {
    const track = `<trk><name>a</name><type>running</type>
      <trkseg><trkpt lat="38.7" lon="-9.1"><ele>12.5</ele><time>2026-03-10T09:00:00Z</time></trkpt>
      <trkpt lon='-9.1' lat='38.701'><time>2026-03-10T09:00:30Z</time></trkpt></trkseg>
      <trkseg><trkpt lat="38.702" lon="-9.1"><ele>14</ele><time>2026-03-10T09:05:00.500Z</time></trkpt></trkseg></trk>`
    const routes = gpxRoutes(file(track + track)) ?? []
    expect(routes).toHaveLength(2)
    expect(routes[0]).toMatchObject({ id: null, start: Date.UTC(2026, 2, 10, 9), kind: 'foot' })
    expect(routes[0]?.fixes).toMatchObject({
      t: [0, 30, 300.5],
      lat: [38.7, 38.701, 38.702],
      lon: [-9.1, -9.1, -9.1],
      h: [12.5, null, 14],
      after: [2],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads how sure each place is, and then the line like one of the phone', ({ file }) => {
    const place = (second: string, acc: string): string =>
      `<trkpt lat="38.7" lon="-9.1"><time>2026-03-10T09:00:${second}Z</time>${acc}</trkpt>`
    const [five, forty] = ['<extensions><accuracy>5</accuracy></extensions>', '<x:accuracy>40.5</x:accuracy>']
    const [all] = gpxRoutes(file(`<trk><trkseg>${place('00', five)}${place('10', forty)}</trkseg></trk>`)) ?? []
    expect(all?.fixes).toMatchObject({ acc: [5, 40.5] })
    expect(all?.fixes.line).toBeUndefined()
    const [some] = gpxRoutes(file(`<trk><trkseg>${place('00', five)}${place('10', '')}</trkseg></trk>`)) ?? []
    expect(some?.fixes).toMatchObject({ acc: [5, 0], line: 'satellites' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a plan, which has no times', ({ file }) => {
    const plan = '<trk><trkseg><trkpt lat="38.7" lon="-9.1"></trkpt><trkpt lat="38.8" lon="-9.1"/></trkseg></trk>'
    expect(gpxRoutes(file(plan))).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['', '{"a":1}', '<html></html>'])('is none for another file (%s)', (text) => {
    expect(gpxRoutes(text)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads what this app writes', () => {
    const track = { v: 1, t: [0, 10, 60], lat: [38.7, 38.71, 38.72], lon: [-9.1, -9.1, -9.2], h: [1, null, 3] } as const
    const lists = { t: [...track.t], lat: [...track.lat], lon: [...track.lon], h: [...track.h], after: [2], air: false }
    const text = gpxOf({ kind: 'bike', startedAt: '2026-03-10T09:00:00.000Z', track: { v: 1, ...lists } }, 'x')
    const { air: _air, ...places } = lists
    expect(gpxRoutes(text)?.[0]).toMatchObject({ kind: 'bike', start: Date.UTC(2026, 2, 10, 9), fixes: places })
  })
})
