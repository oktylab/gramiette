import { expect, it } from 'vitest'
import { gpx } from '@/rules/activity/gpx'

const track = {
  v: 1 as const,
  t: [0, 5, 65],
  lat: [38.71, 38.7101, 38.7105],
  lon: [-9.13, -9.13, -9.1301],
  h: [80.04, null, 82],
  air: false,
  after: [2],
}

it('writes a place with its time and height, and a new segment after a break', () => {
  const text = gpx({ name: 'Walk', startedAt: '2026-12-28T17:00:00.000Z', track })
  expect(text).toContain(
    '<trkpt lat="38.710000" lon="-9.130000"><ele>80.0</ele><time>2026-12-28T17:00:00.000Z</time></trkpt>',
  )
  expect(text).toContain('<trkpt lat="38.710100" lon="-9.130000"><time>2026-12-28T17:00:05.000Z</time></trkpt>')
  expect(text).toMatch(/17:00:05\.000Z<\/time><\/trkpt>\n<\/trkseg>\n<trkseg>\n<trkpt lat="38\.710500"/)
  expect(text.match(/<trkseg>/g)).toHaveLength(2)
})

it('keeps a name with signs of its own from breaking the file', () => {
  const text = gpx({ name: `Tom & "Jo" <3 l'eau`, startedAt: '2026-12-28T17:00:00.000Z', track })
  expect(text).toContain('<name>Tom &amp; &quot;Jo&quot; &lt;3 l&apos;eau</name>')
})
