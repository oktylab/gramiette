import { PROGRESS_RANGE } from '@/frontend/features/progress/config/progress'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { useAppStoredChoice } from '@/frontend/hooks/app/useAppStoredChoice'
import { useAppStoredText } from '@/frontend/hooks/app/useAppStoredText'
import { type ProgressRange, type ProgressSpan } from '@/frontend/features/progress/utils/range/progressRange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Wanted {
  wanted: ProgressRange
  choose: (range: ProgressRange) => void
  own: ProgressSpan | null
  chooseDates: (dates: ProgressSpan) => void
  shown: ProgressRange
  remember: (range: ProgressRange) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useProgressWanted(): Wanted {
  const [wanted, choose] = useAppStoredChoice(STORAGE_KEYS.range, PROGRESS_RANGE.choices, PROGRESS_RANGE.usual)
  const [dates, storeDates] = useAppStoredText(STORAGE_KEYS.rangeDates)
  const [shown, remember] = useAppStoredChoice(STORAGE_KEYS.rangeShown, PROGRESS_RANGE.choices, wanted)
  const [from, to] = dates?.split('/') ?? []
  const own = from && to ? { from, to } : null
  const chooseDates = (span: ProgressSpan): void => storeDates(`${span.from}/${span.to}`)
  return { wanted, choose, own, chooseDates, shown, remember }
}
