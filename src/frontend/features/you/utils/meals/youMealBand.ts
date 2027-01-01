import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { YOU_MEAL_DAY } from '@/frontend/features/you/config/youMeals'
import type { UserSettings } from '@/shared/config/settings/app'
import { clockOf, minutesOf } from '@/shared/utils/clock'
import { DAY_MINUTES } from '@/shared/config/system/units'
import { clamp } from '@/shared/utils/numbers'
import { mealStarts, usualStarts } from '@/frontend/utils/foods/foodMealTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type MealSettings = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouMealBand {
  id: string
  at: number
  length: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bandsOf(settings: MealSettings): YouMealBand[] {
  const dayStart = settings.dayStartHour * 60
  const starts = Object.entries(mealStarts(settings))
    .map(([id, time]) => ({ id, at: dayStart + ((minutesOf(time) - dayStart + DAY_MINUTES) % DAY_MINUTES) }))
    .sort((a, b) => a.at - b.at)
  const end = (starts[0]?.at ?? 0) + DAY_MINUTES
  return starts.map(({ id, at }, index) => ({ id, at, length: (starts[index + 1]?.at ?? end) - at }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function limitsOf(bands: YouMealBand[], index: number, dayStart: number): UiSpan {
  const band = bands[index]
  if (!band) return { from: 0, to: 0 }
  const { leastMealMin } = YOU_MEAL_DAY
  const before = bands[index - 1]
  const from = before ? before.at + leastMealMin : dayStart
  return { from: Math.min(from, band.at), to: Math.max(band.at + band.length - leastMealMin, band.at) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withBorder(bands: YouMealBand[], index: number, at: number): YouMealBand[] {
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
export function withMoved(bands: YouMealBand[], from: number, to: number): YouMealBand[] {
  const moved = bands[from]
  if (!moved || from === to) return bands
  const next = bands.toSpliced(from, 1).toSpliced(to, 0, moved)
  const lengths = new Map(next.map(({ id, length }) => [id, length]))
  for (const end of [0, -1]) {
    const [before, now] = [bands.at(end), next.at(end)]
    if (!before || !now || before.id === now.id) continue
    const night = Math.max(0, before.length - YOU_MEAL_DAY.mostByDayMin)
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
export function withNew(bands: YouMealBand[], id: string): YouMealBand[] {
  const inner = bands.length > 2 ? bands.slice(1, -1) : bands
  const [longest] = inner.toSorted((a, b) => b.length - a.length)
  if (!longest) return [{ id, at: 0, length: DAY_MINUTES }]
  const { snapMin } = YOU_MEAL_DAY
  const length = Math.floor(longest.length / 2 / snapMin) * snapMin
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
export function slotsOf(bands: YouMealBand[], { mealSlots, dayStartHour }: MealSettings): UserSettings['mealSlots'] {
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
export function minuteWithin(time: string, { from, to }: UiSpan): number {
  const minute = minutesOf(time)
  return clamp(minute < from ? minute + DAY_MINUTES : minute, from, to)
}
