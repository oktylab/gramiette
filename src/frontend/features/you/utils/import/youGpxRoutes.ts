import { z } from 'zod'
import { FactsInFile } from '@/shared/schemas/activity/activityData'
import { EXPORT_GPX } from '@/frontend/config/export/exportGpx'
import { jsonRead } from '@/shared/utils/jsonRead'
import { type YouFileRoute, kindNamed } from './youFileRoute'
import { type YouFilePlace, youFixesOfPlaces } from './youFixesOfPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youGpxRoutes(text: string): YouFileRoute[] {
  return inside(text, 'trk').flatMap((track) => routeOf(track) ?? [])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function routeOf(whole: string): YouFileRoute | null {
  const own = ownIn(whole)
  const track = whole.replace(EXPORT_GPX.own, '')
  const pieces = inside(track, 'trkseg').map((piece) =>
    [...piece.matchAll(/<(?:\w+:)?trkpt\s([^>]*[^/>])>([\s\S]*?)<\/(?:\w+:)?trkpt>/g)].flatMap(
      ([, where = '', what = '']) => placeOf(where, what) ?? [],
    ),
  )
  const times = pieces.flat().map(({ at }) => at)
  const { startedAt, finishedAt } = FactsInFile.parse(own)
  const [start, end] = [startedAt?.getTime() ?? times[0], finishedAt?.getTime() ?? times.at(-1)]
  if (start === undefined || end === undefined || end <= start) return null
  const [head = ''] = track.split(/<(?:\w+:)?trkseg/)
  return {
    id: null,
    start,
    end,
    kind: kindNamed(inside(head, 'type')[0] ?? ''),
    distanceM: null,
    fixes: youFixesOfPlaces(pieces, start),
    own,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ownIn(track: string): YouFileRoute['own'] {
  const text = EXPORT_GPX.own.exec(track)?.[1] ?? ''
  const letters: Partial<Record<string, string>> = EXPORT_GPX.letters
  const plain = text.replace(/&(?:#(\d+)|(quot|apos|lt|gt|amp));/g, (_, code: string, name: string) =>
    code ? String.fromCharCode(Number(code)) : (letters[name] ?? ''),
  )
  return z.looseObject({}).safeParse(jsonRead(plain)).data ?? {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeOf(where: string, what: string): YouFilePlace | null {
  const [lat, lon] = ['lat', 'lon'].map((name) =>
    Number(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)`).exec(where)?.[1] ?? NaN),
  )
  const at = Date.parse(inside(what, 'time')[0]?.trim() ?? '')
  if (lat === undefined || lon === undefined || Number.isNaN(lat + lon + at)) return null
  const [h, acc, speed, air, heading] = ['ele', 'accuracy', 'speed', 'pressure', 'heading'].map((name) =>
    known(Number.parseFloat(inside(what, name)[0] ?? '')),
  )
  return { at, lat, lon, h: h ?? null, acc, speed, air, heading }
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
