import { describe, expect, it as base } from 'vitest'
import { gpxOf } from '@/rules/routes/gpxOf'
import { gpxRoutes } from '@/rules/routes/gpxRoutes'
import { fixesOf } from '../../plugins/builders/fixes'
import { trackOfPlaces } from '../../plugins/builders/tracks'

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
  it('reads what this app writes: every place as the phone said it', () => {
    const said = fixesOf(20, (second) => ({
      north: 10 + 1.4 * second,
      acc: 5 + second / 10,
      air: 1013.2,
      speed: 1.4,
      heading: second * 9,
      ground: second === 7 ? null : 40.5 + second,
    }))
    const fixes = { ...said, after: [12], speed: said.speed.map((speed, i) => (i === 3 ? null : speed)) }
    const track = trackOfPlaces({ places: 2 })
    const text = gpxOf({ kind: 'bike', startedAt: '2026-03-10T09:00:00.000Z', track, fixes, corrections: [] }, 'x')
    expect(gpxRoutes(text)).toMatchObject([{ kind: 'bike', start: Date.UTC(2026, 2, 10, 9), fixes }])
    expect(gpxRoutes(text)?.[0]?.fixes.line).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the line of one that somebody put right, without what they took away', () => {
    const fixes = fixesOf(20, (second) => ({ north: 1.4 * second }))
    const track = trackOfPlaces({ places: 3, after: [2], lat: [38.7, 38.71, 38.72] })
    const corrections = [{ is: 'break' as const, from: 4, to: 9 }]
    const text = gpxOf({ kind: 'foot', startedAt: '2026-03-10T09:00:00.000Z', track, fixes, corrections }, 'x')
    const { t, lat, lon, after } = track
    expect(gpxRoutes(text)?.[0]?.fixes).toMatchObject({ t, lat, lon, after, line: 'satellites' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a speed and a pressure that cannot be', ({ file }) => {
    const place = (second: string, extra: string): string =>
      `<trkpt lat="38.7" lon="-9.1"><time>2026-03-10T09:00:${second}Z</time><accuracy>5</accuracy>${extra}</trkpt>`
    const odd = place('00', '<speed>-1</speed><pressure>101320</pressure>') + place('10', '<speed>1.5</speed>')
    const [route] = gpxRoutes(file(`<trk><trkseg>${odd}</trkseg></trk>`)) ?? []
    expect(route?.fixes).toMatchObject({ speed: [null, 1.5], air: [null, null] })
  })
})
