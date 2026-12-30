import type { ActivityKind, Track } from '@/domain/activity'

interface Told {
  kind: ActivityKind
  startedAt: string
  track: Track
}

const TYPES: Record<ActivityKind, string> = { foot: 'walking', bike: 'cycling' }

// A route as a .gpx file, which maps and other sports apps read. After a break a new piece begins.
export function gpxOf({ kind, startedAt, track }: Told, app: string): string {
  const start = Date.parse(startedAt)
  const breaks = new Set(track.after)
  const places = track.t.map((t, i) => {
    const height = track.h[i]
    const ele = typeof height === 'number' ? `<ele>${height}</ele>` : ''
    const time = new Date(start + t * 1000).toISOString()
    const next = breaks.has(i) ? '</trkseg><trkseg>\n' : ''
    return `${next}<trkpt lat="${track.lat[i]}" lon="${track.lon[i]}">${ele}<time>${time}</time></trkpt>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${app}" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><time>${startedAt}</time></metadata>
<trk><type>${TYPES[kind]}</type><trkseg>
${places.join('\n')}
</trkseg></trk>
</gpx>
`
}
