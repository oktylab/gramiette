import type { Track } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'

interface Named {
  name: string
  startedAt: string
  track: Track
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }
const escaped = (text: string): string => text.replace(/[&<>"']/g, (sign) => ESCAPES[sign] ?? sign)

// The way as GPX 1.1 (topografix.com/GPX/1/1), which every other app and map reads. A break starts a new segment.
export function gpx({ name, startedAt, track }: Named): string {
  const start = Date.parse(startedAt)
  const breaks = new Set(track.after)
  const places = track.t.map((t, i) => {
    const h = track.h[i]
    const height = h === null || h === undefined ? '' : `<ele>${h.toFixed(1)}</ele>`
    const time = `<time>${new Date(start + t * SECOND_MS).toISOString()}</time>`
    const place = `<trkpt lat="${track.lat[i]?.toFixed(6)}" lon="${track.lon[i]?.toFixed(6)}">${height}${time}</trkpt>`
    return breaks.has(i) ? `</trkseg>\n<trkseg>\n${place}` : place
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Portion" xmlns="http://www.topografix.com/GPX/1/1">',
    `<metadata><time>${new Date(start).toISOString()}</time></metadata>`,
    `<trk><name>${escaped(name)}</name>`,
    `<trkseg>\n${places.join('\n')}\n</trkseg>`,
    '</trk>',
    '</gpx>',
    '',
  ].join('\n')
}
