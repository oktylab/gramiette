import type { UserSettings } from '@/config/settings/app'
import { clamp } from '@/domain/numbers'
import { clockOf, DAY_MINUTES, minutesOf } from '@/rules/days/clock'
import { mealStarts, usualStarts } from '@/rules/meals/mealTimes'
import { BY_DAY, LEAST, SNAP } from './mealBands.const'

type MealSettings = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

// The hours of a meal. Together they are the whole day: where one ends the next begins, and the last goes on to the first.
export interface MealBand {
  id: string
  /** minutes from midnight, of the day after too */
  at: number
  length: number
}

export interface Limits {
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
// How far the start of a meal can go. The first one stays on its side of the start of the day.
export function limitsOf(bands: MealBand[], index: number, dayStart: number): Limits {
  const band = bands[index]
  if (!band) return { from: 0, to: 0 }
  const before = bands[index - 1]
  const from = before ? before.at + LEAST : dayStart
  return { from: Math.min(from, band.at), to: Math.max(band.at + band.length - LEAST, band.at) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A border goes to another minute; both meals at it change.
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
// A meal goes to another place in the day, and every one keeps how long it is. The night is not theirs: it stays with
// whatever is first and last now.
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
// One more takes the second half of the longest one, but not of the night, which the first and the last share.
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
// The meals in the order of the day. A usual hour is not kept, so that it can move with the start of the day.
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
// A time of the clock as the minute that lies within the limits.
export function minuteWithin(time: string, { from, to }: Limits): number {
  const minute = minutesOf(time)
  return clamp(minute < from ? minute + DAY_MINUTES : minute, from, to)
}
