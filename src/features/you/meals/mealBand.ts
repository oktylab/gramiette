import type { UserSettings } from '@/config/settings/app'
import { clockOf, DAY_MINUTES, minutesOf } from '@/domain/clock'
import { clamp } from '@/domain/numbers'
import { mealStarts, usualStarts } from '@/rules/meals/mealTimes'

export const SNAP = 15

const LEAST = 60

const BY_DAY = 180

type MealSettings = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

export interface MealBand {
  id: string
  at: number
  length: number
}

interface Limits {
  from: number
  to: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bandsOf(settings: MealSettings): MealBand[] {
  const dayStart = settings.dayStartHour * 60
  const starts = Object.entries(mealStarts(settings))
    .map(([id, time]) => ({ id, at: dayStart + ((minutesOf(time) - dayStart + DAY_MINUTES) % DAY_MINUTES) }))
    .sort((a, b) => a.at - b.at)
  const end = (starts[0]?.at ?? 0) + DAY_MINUTES
  return starts.map(({ id, at }, index) => ({ id, at, length: (starts[index + 1]?.at ?? end) - at }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function limitsOf(bands: MealBand[], index: number, dayStart: number): Limits {
  const band = bands[index]
  if (!band) return { from: 0, to: 0 }
  const before = bands[index - 1]
  const from = before ? before.at + LEAST : dayStart
  return { from: Math.min(from, band.at), to: Math.max(band.at + band.length - LEAST, band.at) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withBorder(bands: MealBand[], index: number, at: number): MealBand[] {
  const by = at - (bands[index]?.at ?? at)
  if (!by) return bands
  const other = (index - 1 + bands.length) % bands.length
  return bands.map((band, i) => {
    const moved = i === index ? { ...band, at, length: band.length - by } : band
    return i === other ? { ...moved, length: moved.length + by } : moved
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withMoved(bands: MealBand[], from: number, to: number): MealBand[] {
  const moved = bands[from]
  if (!moved || from === to) return bands
  const next = bands.toSpliced(from, 1).toSpliced(to, 0, moved)
  const lengths = new Map(next.map(({ id, length }) => [id, length]))
  for (const end of [0, -1]) {
    const [before, now] = [bands.at(end), next.at(end)]
    if (!before || !now || before.id === now.id) continue
    const night = Math.max(0, before.length - BY_DAY)
    lengths.set(before.id, before.length - night)
    lengths.set(now.id, (lengths.get(now.id) ?? 0) + night)
  }
  let at = bands[0]?.at ?? 0
  return next.map(({ id }) => {
    const placed = { id, at, length: lengths.get(id) ?? 0 }
    at += placed.length
    return placed
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withNew(bands: MealBand[], id: string): MealBand[] {
  const inner = bands.length > 2 ? bands.slice(1, -1) : bands
  const [longest] = inner.toSorted((a, b) => b.length - a.length)
  if (!longest) return [{ id, at: 0, length: DAY_MINUTES }]
  const length = Math.floor(longest.length / 2 / SNAP) * SNAP
  const rest = longest.length - length
  return bands.flatMap((band) =>
    band === longest
      ? [
          { ...band, length: rest },
          { id, at: band.at + rest, length },
        ]
      : [band],
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function slotsOf(bands: MealBand[], { mealSlots, dayStartHour }: MealSettings): UserSettings['mealSlots'] {
  const starts = new Map(bands.map(({ id, at }) => [id, clockOf(at)]))
  const placeOf = (id: string): number => {
    const place = bands.findIndex((band) => band.id === id)
    return place < 0 ? bands.length : place
  }
  const inOrder = mealSlots.toSorted((a, b) => placeOf(a.id) - placeOf(b.id))
  const usual = usualStarts({ mealSlots: inOrder, dayStartHour })
  return inOrder.map(({ from: _from, ...meal }) => {
    const from = starts.get(meal.id)
    return from && from !== usual[meal.id] ? { ...meal, from } : meal
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function minuteWithin(time: string, { from, to }: Limits): number {
  const minute = minutesOf(time)
  return clamp(minute < from ? minute + DAY_MINUTES : minute, from, to)
}
