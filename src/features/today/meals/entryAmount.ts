import type { Entry } from '@/contracts/diaryEntries'
import type { T } from '@/i18n'
import { amountText } from '@/page/format/amountText'
import type { Fmt } from '@/page/format/makeFormat'

export function entryAmount(entry: Entry, t: T, fmt: Fmt): string {
  const { amount, unit, snapshot, equivalentQuantity, equivalentUnit } = entry
  if (snapshot.source === 'custom') return ''
  const text = amountText({ amount, unit }, snapshot, { t, num: fmt.num, imperial: fmt.volumeUnit === 'fl oz' })
  if (!unit.startsWith('serving') || !equivalentQuantity || !equivalentUnit) return text
  const weight = fmt.grams(equivalentQuantity, equivalentUnit)
  return text === weight ? text : `${text} (${weight})`
}
