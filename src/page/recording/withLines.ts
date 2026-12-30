import type { Fixes } from '@/domain/activity'

const FIELDS = 9

const OLDER_FIELDS = 8

export function withLines(fixes: Fixes, lines: string[]): Fixes {
  const heading = [...(fixes.heading ?? fixes.t.map(() => null))]
  const all: Fixes = {
    ...fixes,
    t: [...fixes.t],
    lat: [...fixes.lat],
    lon: [...fixes.lon],
    h: [...fixes.h],
    acc: [...fixes.acc],
    air: [...fixes.air],
    speed: [...fixes.speed],
    heading,
    after: [...fixes.after],
  }
  for (const line of lines) {
    const fields = line.split(',')
    const [t, lat, lon, h, acc, air, , speed, turn] = fields.map((field) => (field === '' ? null : Number(field)))
    if (fields.length !== FIELDS && fields.length !== OLDER_FIELDS) continue
    if (!isKnown(t) || !isKnown(lat) || !isKnown(lon) || !isKnown(acc)) continue
    if (fields[6] === '1' && all.t.length) all.after.push(all.t.length)
    all.t.push(t)
    all.lat.push(lat)
    all.lon.push(lon)
    all.h.push(isKnown(h) ? h : null)
    all.acc.push(acc)
    all.air.push(isKnown(air) ? air : null)
    all.speed.push(isKnown(speed) ? speed : null)
    heading.push(isKnown(turn) ? turn : null)
  }
  return { ...all, ground: upToNow(fixes.ground, all.t.length) }
}

const isKnown = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const upToNow = (ground: Fixes['ground'], places: number): Fixes['ground'] =>
  ground && Array.from({ length: places }, (_, i) => ground[i] ?? null)
