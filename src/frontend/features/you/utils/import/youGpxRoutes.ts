import { type YouFileRoute, kindNamed } from './youFileRoute'
import { type YouFilePlace, youFixesOfPlaces } from './youFixesOfPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youGpxRoutes(text: string): YouFileRoute[] | null {
  if (!/<(\w+:)?gpx[\s>]/.test(text)) return null
  return inside(text, 'trk').flatMap((track) => routeOf(track) ?? [])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function routeOf(track: string): YouFileRoute | null {
  const pieces = inside(track, 'trkseg').map((piece) =>
    [...piece.matchAll(/<(?:\w+:)?trkpt\s([^>]*[^/>])>([\s\S]*?)<\/(?:\w+:)?trkpt>/g)].flatMap(
      ([, where = '', what = '']) => placeOf(where, what) ?? [],
    ),
  )
  const times = pieces.flat().map(({ at }) => at)
  const [start, end] = [times[0], times.at(-1)]
  if (start === undefined || end === undefined || end <= start) return null
  const [head = ''] = track.split(/<(?:\w+:)?trkseg/)
  return {
    id: null,
    start,
    end,
    kind: kindNamed(inside(head, 'type')[0] ?? ''),
    distanceM: null,
    fixes: youFixesOfPlaces(pieces, start),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeOf(where: string, what: string): YouFilePlace | null {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function known(value: number): number | undefined {
  return Number.isNaN(value) ? undefined : value
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inside(text: string, name: string): string[] {
  const marks = new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${name}>`, 'g')
  return [...text.matchAll(marks)].map(([, content = '']) => content)
}
