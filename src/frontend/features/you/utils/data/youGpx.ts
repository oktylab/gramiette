import type { Correction, Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import type { ActivityKind } from '@/shared/enums/activity'
import { youPressures } from './youPressures'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Told {
  kind: ActivityKind
  startedAt: string
  track: Track
  fixes: Fixes | null
  corrections: Correction[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Said = Pick<Fixes, 't' | 'lat' | 'lon' | 'h' | 'after'> &
  Partial<Pick<Fixes, 'acc' | 'speed' | 'air' | 'heading' | 'ground'>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youGpx({ kind, startedAt, track, fixes, corrections }: Told, app: string): string {
  const { t, lat, lon, h, after } = track
  const said: Said = fixes && !fixes.line && !corrections.length ? { ...fixes, air: youPressures(fixes) } : { t, lat, lon, h, after }
  const start = Date.parse(startedAt)
  const breaks = new Set(said.after)
  const places = said.t.map((second, i) => {
    const next = breaks.has(i) ? '</trkseg><trkseg>\n' : ''
    const time = new Date(start + second * 1000).toISOString()
    return `${next}<trkpt lat="${said.lat[i]}" lon="${said.lon[i]}">${marked('ele', said.h[i])}<time>${time}</time>${extrasOf(said, i)}</trkpt>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${app}" xmlns="http://www.topografix.com/GPX/1/1" xmlns:own="https://github.com/oktylab/gramiette">
<metadata><time>${startedAt}</time></metadata>
<trk><type>${kind === 'foot' ? 'walking' : 'cycling'}</type><trkseg>
${places.join('\n')}
</trkseg></trk>
</gpx>
`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function extrasOf({ acc, speed, air, heading, ground }: Said, i: number): string {
  const extras = [
    marked('own:accuracy', acc?.[i]),
    marked('own:speed', speed?.[i]),
    marked('own:pressure', air?.[i]),
    marked('own:heading', heading?.[i]),
    marked('own:ground', ground?.[i]),
  ].join('')
  return extras && `<extensions>${extras}</extensions>`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function marked(name: string, value: number | null | undefined): string {
  return typeof value === 'number' ? `<${name}>${value}</${name}>` : ''

}