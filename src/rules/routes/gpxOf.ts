import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'

interface Told {
  kind: ActivityKind
  startedAt: string
  track: Track
  /** null where only the line was kept */
  fixes: Fixes | null
  corrections: Correction[]
}

type Said = Pick<Fixes, 't' | 'lat' | 'lon' | 'h' | 'after'> &
  Partial<Pick<Fixes, 'acc' | 'speed' | 'air' | 'heading' | 'ground'>>

const TYPES: Record<ActivityKind, string> = { foot: 'walking', bike: 'cycling' }
// Only a name: what a .gpx file has no word for stands under it, and other apps pass over it.
const OWN = 'https://github.com/oktylab/gramiette'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// An activity as a .gpx file, which maps and other sports apps read: every place as the phone said it, so that it can be read
// again as it was recorded. What the person put right is known only to the line, and then that is written. After a break a new
// piece begins.
export function gpxOf({ kind, startedAt, track, fixes, corrections }: Told, app: string): string {
  const { t, lat, lon, h, after } = track
  const said: Said = fixes && !fixes.line && !corrections.length ? fixes : { t, lat, lon, h, after }
  const start = Date.parse(startedAt)
  const breaks = new Set(said.after)
  const places = said.t.map((second, i) => {
    const next = breaks.has(i) ? '</trkseg><trkseg>\n' : ''
    const time = new Date(start + second * 1000).toISOString()
    return `${next}<trkpt lat="${said.lat[i]}" lon="${said.lon[i]}">${marked('ele', said.h[i])}<time>${time}</time>${extrasOf(said, i)}</trkpt>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${app}" xmlns="http://www.topografix.com/GPX/1/1" xmlns:own="${OWN}">
<metadata><time>${startedAt}</time></metadata>
<trk><type>${TYPES[kind]}</type><trkseg>
${places.join('\n')}
</trkseg></trk>
</gpx>
`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Metres it may be off, m/s, hPa, degrees from north that the phone pointed to, and how high the map says the ground is.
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

const marked = (name: string, value: number | null | undefined): string =>
  typeof value === 'number' ? `<${name}>${value}</${name}>` : ''
