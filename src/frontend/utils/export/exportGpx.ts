import { z } from 'zod'
import { linesOfFile } from '@/shared/calculations/activity/file/recordedInFile'
import { wayInFile } from '@/shared/calculations/activity/file/wayInFile'
import { recordingOfLines } from '@/shared/calculations/activity/recording/recordingRead'
import { recordedStart } from '@/shared/calculations/activity/way/arrival'
import { APP } from '@/shared/config/system/app'
import { FactsInFile } from '@/shared/schemas/activity/activityData'
import type { Track } from '@/shared/schemas/activity/activityTrack'
import { EXPORT_GPX } from '@/frontend/config/export/exportGpx'
import { attributes, decimal, inMarks, marked } from './exportGpxMarks'
import { type ExportGpxSaid, exportGpxSaid } from './exportGpxSaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ExportGpxNames {
  name: string
  desc: string
  type: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function exportGpx(file: string, { name, desc, type }: ExportGpxNames, madeAt: Date): string {
  const own = z.looseObject({}).parse(JSON.parse(file))
  const way = wayInFile(own)
  if (!way) throw new Error('The file holds no way')
  const { startedAt, detail } = way
  const { clock, gps, network, nmea, geomagneticField } = FactsInFile.parse(own).recording
  const recording = recordingOfLines(linesOfFile({ clock, gps, network, nmea, geomagneticField }))
  const saidAt = exportGpxSaid(recording, recordedStart({ startedAt, startMoved: detail.startMoved }))
  const names = marked('name', name) + marked('desc', desc)
  const src = (['gps', 'network'] as const).filter((list) => recording[list].length).join(', ')
  const link = `<link ${attributes({ href: APP.home })}>${marked('text', APP.name)}</link>`
  const made = marked('time', madeAt.toISOString()) + marked('keywords', type) + boundsOf(detail.track)
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx ${attributes({ version: '1.1', creator: `${APP.name} ${APP.version}`, ...EXPORT_GPX.names })}>
<metadata>${names}${link}${made}</metadata>
<trk>${names}${marked('src', src)}${link}<number>1</number>${marked('type', type)}
<extensions><own:activity>${inMarks(file)}</own:activity></extensions>
<trkseg>
${placesOf(detail.track, startedAt, saidAt)}
</trkseg></trk>
</gpx>
`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boundsOf({ lat, lon }: Track): string {
  if (!lat.length) return ''
  const edge = (pick: (one: number, other: number) => number, values: number[]): string =>
    decimal(
      values.reduce((one, other) => pick(one, other)),
      EXPORT_GPX.decimals.degrees,
    )
  const [minlat, minlon] = [edge(Math.min, lat), edge(Math.min, lon)]
  const [maxlat, maxlon] = [edge(Math.max, lat), edge(Math.max, lon)]
  return `<bounds ${attributes({ minlat, minlon, maxlat, maxlon })}/>`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placesOf({ t, lat, lon, h, after }: Track, startedAt: Date, saidAt: (at: number) => ExportGpxSaid): string {
  const { degrees, metres } = EXPORT_GPX.decimals
  const breaks = new Set(after)
  const places = t.map((second, i) => {
    const at = startedAt.getTime() + second * 1000
    const where = attributes({ lat: decimal(lat[i] ?? 0, degrees), lon: decimal(lon[i] ?? 0, degrees) })
    const height = h[i]
    const ele = typeof height === 'number' ? decimal(height, metres) : undefined
    const { magvar, geoidheight, src, fix, sat, hdop, vdop, pdop, ageofdgpsdata, dgpsid } = saidAt(at)
    const time = new Date(at).toISOString()
    const marks = { ele, time, magvar, geoidheight, src, fix, sat, hdop, vdop, pdop, ageofdgpsdata, dgpsid }
    const said = Object.entries(marks).map(([mark, value]) => marked(mark, value))
    return `${breaks.has(i) ? '</trkseg>\n<trkseg>\n' : ''}<trkpt ${where}>${said.join('')}</trkpt>`
  })
  return places.join('\n')
}
