import { describe, expect, it } from 'vitest'
import { exportGpx } from '@/frontend/utils/export/exportGpx'
import { activityInFile } from '../../../plugins/builders/activityInFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the GPX file of an activity', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fills every field of the standard it knows, in the order GPX 1.1 asks for', () => {
    const about = { name: 'Walk <1>', desc: '84 m & back', type: 'walking' }
    const text = exportGpx(JSON.stringify(activityInFile), about, new Date('2026-03-11T10:00:00Z'))
    const names = '<name>Walk &#60;1&#62;</name><desc>84 m &#38; back</desc>'
    const link = '<link href="https://github.com/oktylab/gramiette"><text>Gramiette</text></link>'
    const lines = text.split('\n')
    expect(lines[1]).toMatch(
      /^<gpx version="1\.1" creator="Gramiette [^"]+" xmlns="http:\/\/www\.topografix\.com\/GPX\/1\/1"/,
    )
    expect(lines[2]).toContain(`<metadata>${names}${link}<time>2026-03-11T10:00:00.000Z</time>`)
    expect(lines[2]).toContain(
      '<keywords>walking</keywords><bounds minlat="38.7" minlon="-9.12" maxlat="38.71" maxlon="0.0000002"/></metadata>',
    )
    expect(lines[3]).toBe(`<trk>${names}<src>gps, network</src>${link}<number>1</number><type>walking</type>`)
    expect(lines.slice(5)).toEqual([
      '<trkseg>',
      '<trkpt lat="38.7" lon="-9.1"><ele>20.12</ele><time>2026-03-10T09:00:00.000Z</time><magvar>358.5</magvar><geoidheight>51.5</geoidheight><src>gps</src><fix>dgps</fix><sat>11</sat><hdop>0.9</hdop><vdop>1.7</vdop><pdop>1.9</pdop><ageofdgpsdata>1</ageofdgpsdata><dgpsid>120</dgpsid></trkpt>',
      '<trkpt lat="38.7" lon="0.0000002"><time>2026-03-10T09:00:30.000Z</time><magvar>358.5</magvar><src>network</src><fix>none</fix><sat>0</sat><hdop>99.9</hdop></trkpt>',
      '</trkseg>',
      '<trkseg>',
      '<trkpt lat="38.71" lon="-9.12"><ele>-3</ele><time>2026-03-10T09:01:00.000Z</time><magvar>358.5</magvar></trkpt>',
      '</trkseg></trk>',
      '</gpx>',
      '',
    ])
    const marks = text.replace(/<\/?[a-z][^<>]*>|<\?[^<>]*>/gi, '')
    expect(marks, 'what the app adds is no mark').not.toMatch(/[<>]/)
    const own: unknown = JSON.parse(/<own:activity>(.*)<\/own:activity>/.exec(text)?.[1] ?? '')
    expect(own).toEqual(activityInFile)
  })
})
