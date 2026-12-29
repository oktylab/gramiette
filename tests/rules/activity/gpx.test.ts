import { describe, expect, it as base } from 'vitest'
import { gpx } from '@/rules/activity/gpx'

/** `file(name)`: a way of three places from 17:00 on, with a break before the last and no height for the second */
const it = base.extend('file', () => (name: string): string => {
  const track = {
    v: 1 as const,
    t: [0, 5, 65],
    lat: [38.71, 38.7101, 38.7105],
    lon: [-9.13, -9.13, -9.1301],
    h: [80.04, null, 82],
    air: false,
    after: [2],
  }
  return gpx({ name, startedAt: '2026-12-28T17:00:00.000Z', track })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('gpx, a way for other apps', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes each place with its time, and its height where that is known', ({ file }) => {
    const text = file('Walk')
    expect(text).toContain(
      '<trkpt lat="38.710000" lon="-9.130000"><ele>80.0</ele><time>2026-12-28T17:00:00.000Z</time></trkpt>',
    )
    expect(text).toContain('<trkpt lat="38.710100" lon="-9.130000"><time>2026-12-28T17:00:05.000Z</time></trkpt>')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins a new segment after a break', ({ file }) => {
    const [, before, after, ...more] = file('Walk').split('<trkseg>')
    expect([before?.match(/<trkpt/g)?.length, after?.match(/<trkpt/g)?.length, more]).toEqual([2, 1, []])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a name with signs of its own from breaking the file', ({ file }) => {
    expect(file(`Tom & "Jo" <3 l'eau`)).toContain('<name>Tom &amp; &quot;Jo&quot; &lt;3 l&apos;eau</name>')
  })
})
