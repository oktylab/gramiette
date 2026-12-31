import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import type { T } from '@/shared/i18n/language/translator'
import { amountText } from '@/frontend/utils/format/formatAmountText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function todayEntryAmount(entry: Entry, t: T, fmt: FormatFmt): string {
  const { amount, unit, snapshot, equivalentQuantity, equivalentUnit } = entry
  if (snapshot.source === 'custom') return ''
  const text = amountText({ amount, unit }, snapshot, { t, num: fmt.num, imperial: fmt.volumeUnit === 'fl oz' })
  if (!unit.startsWith('serving') || !equivalentQuantity || !equivalentUnit) return text
  const weight = fmt.grams(equivalentQuantity, equivalentUnit)
  return text === weight ? text : `${text} (${weight})`
}
