import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { useStoredText } from '@/page/storage/useStoredText'
import { type Range, RANGES, type Span, USUAL_RANGE } from './range'
import { BETWEEN } from './useWanted.const'

export interface Wanted {
  wanted: Range
  choose: (range: Range) => void
  /** the dates the person set */
  own: Span | null
  chooseDates: (dates: Span) => void
  /** what the charts showed the last time: another one where the wanted one cannot be had */
  shown: Range
  remember: (range: Range) => void
}

// What was chosen last on this phone, which is known at once.
export function useWanted(): Wanted {
  const [wanted, choose] = useStoredChoice('app-range', RANGES, USUAL_RANGE)
  const [dates, storeDates] = useStoredText('app-range-dates')
  const [shown, remember] = useStoredChoice('app-range-shown', RANGES, wanted)
  const [from, to] = dates?.split(BETWEEN) ?? []
  const own = from && to ? { from, to } : null
  const chooseDates = (span: Span): void => storeDates(`${span.from}${BETWEEN}${span.to}`)
  return { wanted, choose, own, chooseDates, shown, remember }
}
