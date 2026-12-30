import type { Correction } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Place } from '@/rules/activity/distance'

interface Said extends Stretch {
  is: Correction['is']
  /** the number of the last place of the phone */
  last: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is taken out of the way lies between two places that stay, unless it is its beginning or its end.
export function corrected({ from, to, is, last }: Said): Correction {
  const isTakenOut = is === 'straight' || is === 'break'
  if (!isTakenOut || to - from < 2) return { from, to, is }
  return { from: from === 0 ? 0 : from + 1, to: to === last ? last : to - 1, is }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One point of the line, the `step`th, taken out or put somewhere else: the line goes straight to the points beside it.
export function withPoint(at: number[], step: number, last: number, put?: Place): Correction {
  const [before, id = 0, after] = [at[step - 1], at[step], at[step + 1]]
  // at an end of the way, a point that is put somewhere stands alone, and one that is taken out takes the rest with it
  const [first, end] = put ? [id, id] : [0, last]
  return {
    from: before === undefined ? first : before + 1,
    to: after === undefined ? end : after - 1,
    is: 'straight',
    ...(put && { put: { at: id, lat: put.lat, lon: put.lon } }),
  }
}
