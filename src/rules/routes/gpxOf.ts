import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'

const TYPES: Record<ActivityKind, string> = { foot: 'walking', bike: 'cycling' }

const OWN = 'https://github.com/oktylab/gramiette'

interface Told {
  kind: ActivityKind
  startedAt: string
  track: Track
  fixes: Fixes | null
  corrections: Correction[]
}

type Said = Pick<Fixes, 't' | 'lat' | 'lon' | 'h' | 'after'> &
  Partial<Pick<Fixes, 'acc' | 'speed' | 'air' | 'heading' | 'ground'>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
