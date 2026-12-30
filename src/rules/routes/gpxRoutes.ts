import type { FileRoute } from './FileRoute'
import { type FilePlace, fixesOfPlaces } from './fixesOfPlaces'
import { kindNamed } from './kindNamed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a .gpx file holds, each of its tracks one route. Null for any other file. A track whose places have no times is a plan
// and nothing that somebody did, and is left out.
export function gpxRoutes(text: string): FileRoute[] | null {
  if (!/<(\w+:)?gpx[\s>]/.test(text)) return null
  return inside(text, 'trk').flatMap((track) => routeOf(track) ?? [])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function routeOf(track: string): FileRoute | null {
  const pieces = inside(track, 'trkseg').map((piece) =>
    [...piece.matchAll(/<(?:\w+:)?trkpt\s([^>]*[^/>])>([\s\S]*?)<\/(?:\w+:)?trkpt>/g)].flatMap(
      ([, where = '', what = '']) => placeOf(where, what) ?? [],
    ),
  )
  const times = pieces.flat().map(({ at }) => at)
  const [start, end] = [times[0], times.at(-1)]
  if (start === undefined || end === undefined || end <= start) return null
  // what is said of the track stands before its places
  const [head = ''] = track.split(/<(?:\w+:)?trkseg/)
  return {
    id: null,
    start,
    end,
    kind: kindNamed(inside(head, 'type')[0] ?? ''),
    distanceM: null,
    fixes: fixesOfPlaces(pieces, start),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeOf(where: string, what: string): FilePlace | null {
  const [lat, lon] = ['lat', 'lon'].map((name) =>
    Number(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)`).exec(where)?.[1] ?? NaN),
  )
  const at = Date.parse(inside(what, 'time')[0]?.trim() ?? '')
  if (lat === undefined || lon === undefined || Number.isNaN(lat + lon + at)) return null
  const [h, acc, speed, air, heading, ground] = ['ele', 'accuracy', 'speed', 'pressure', 'heading', 'ground'].map(
    (name) => known(Number.parseFloat(inside(what, name)[0] ?? '')),
  )
  return { at, lat, lon, h: h ?? null, acc, speed, air, heading, ground }
}

const known = (value: number): number | undefined => (Number.isNaN(value) ? undefined : value)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stands between the marks of this name, for each of them.
function inside(text: string, name: string): string[] {
  const marks = new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`, 'g')
  return [...text.matchAll(marks)].map(([, content = '']) => content)
}
