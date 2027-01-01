import { describe, expect, it as base } from 'vitest'
import { youGpxRoutes } from '@/frontend/features/you/utils/import/youGpxRoutes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    const routes = youGpxRoutes(file(track + track))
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
    const [all] = youGpxRoutes(file(`<trk><trkseg>${place('00', five)}${place('10', forty)}</trkseg></trk>`))
    expect(all?.fixes).toMatchObject({ acc: [5, 40.5] })
    expect(all?.fixes.line).toBeUndefined()
    const [some] = youGpxRoutes(file(`<trk><trkseg>${place('00', five)}${place('10', '')}</trkseg></trk>`))
    expect(some?.fixes).toMatchObject({ acc: [5, 0], line: 'satellites' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a plan, which has no times', ({ file }) => {
    const plan = '<trk><trkseg><trkpt lat="38.7" lon="-9.1"></trkpt><trkpt lat="38.8" lon="-9.1"/></trkseg></trk>'
    expect(youGpxRoutes(file(plan))).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['', '{"a":1}', '<html></html>'])('is none for another file (%s)', (text) => {
    expect(youGpxRoutes(text)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads what this app adds to a track, also when another program wrote the file again', ({ file }) => {
    const own = { startedAt: '2026-03-10T08:59:58.500Z', finishedAt: '2026-03-10T09:10:00Z', recording: { gps: [] } }
    const place = '<trkpt lat="38.7" lon="-9.1"><time>2026-03-10T09:00:00Z</time></trkpt>'
    const text = JSON.stringify(own).replaceAll('"', '&quot;').replace('gps', '&#103;ps')
    const read = (added: string): unknown =>
      youGpxRoutes(file(`<trk><extensions>${added}</extensions><trkseg>${place}</trkseg></trk>`))
    const [start, end] = [Date.parse(own.startedAt), Date.parse(own.finishedAt)]
    expect(read(`<ns1:activity xmlns:ns1="x">${text}</ns1:activity>`)).toMatchObject([{ own, start, end }])
    expect(read('<own:activity>{"startedAt":</own:activity>'), 'one place alone is no way').toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a place that cannot be, and one that is not later than the last', ({ file }) => {
    const place = (second: string, lat: number, lon: number): string =>
      `<trkpt lat="${lat}" lon="${lon}"><time>2026-03-10T09:00:${second}Z</time></trkpt>`
    const greenwich = [place('00', 51.478, 0), place('20', 51.479, 0)]
    const none = [place('05', 0, 0), place('10', 91, 0), place('15', 51.478, 181), place('20', 51.5, 0)]
    const track = [greenwich[0], ...none.slice(0, 3), greenwich[1], none[3]].join('')
    const [route] = youGpxRoutes(file(`<trk><trkseg>${track}</trkseg></trk>`))
    expect(route?.fixes).toMatchObject({ t: [0, 20], lat: [51.478, 51.479], lon: [0, 0] })
    expect(youGpxRoutes(file(`<trk><trkseg>${greenwich[0]}</trkseg></trk>`)), 'one place is no way').toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a speed and a pressure that cannot be', ({ file }) => {
    const place = (second: string, extra: string): string =>
      `<trkpt lat="38.7" lon="-9.1"><time>2026-03-10T09:00:${second}Z</time><accuracy>5</accuracy>${extra}</trkpt>`
    const odd = place('00', '<speed>-1</speed><pressure>101320</pressure>') + place('10', '<speed>1.5</speed>')
    const [route] = youGpxRoutes(file(`<trk><trkseg>${odd}</trkseg></trk>`))
    expect(route?.fixes).toMatchObject({ speed: [null, 1.5], air: [null, null] })
  })
})
