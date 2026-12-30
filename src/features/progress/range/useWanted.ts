import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { useStoredText } from '@/page/storage/useStoredText'
import { type Range, RANGES, type Span, USUAL_RANGE } from './range'

const BETWEEN = '/'

interface Wanted {
  wanted: Range
  choose: (range: Range) => void
  own: Span | null
  chooseDates: (dates: Span) => void
  shown: Range
  remember: (range: Range) => void
}

export function useWanted(): Wanted {
  const [wanted, choose] = useStoredChoice('app-range', RANGES, USUAL_RANGE)
  const [dates, storeDates] = useStoredText('app-range-dates')
  const [shown, remember] = useStoredChoice('app-range-shown', RANGES, wanted)
  const [from, to] = dates?.split(BETWEEN) ?? []
  const own = from && to ? { from, to } : null
  const chooseDates = (span: Span): void => storeDates(`${span.from}${BETWEEN}${span.to}`)
  return { wanted, choose, own, chooseDates, shown, remember }
}
