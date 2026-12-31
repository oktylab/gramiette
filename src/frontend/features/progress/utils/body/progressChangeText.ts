import { daysBetween } from '@/shared/utils/days'
import { progressTimeSpan } from '@/frontend/features/progress/utils/range/progressTimeSpan'
import type { T } from '@/shared/i18n/language/translator'
import { signed } from '@/frontend/utils/format/formatAmountText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import type { BodyMeasurement, BodyTapeUnits } from '@/frontend/utils/body/bodyTapeUnits'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressChangeText(
  items: BodyMeasurement[],
  { toShown, unit }: BodyTapeUnits,
  t: T,
  { fmt, locale }: { fmt: Pick<FormatFmt, 'num' | 'date'>; locale: string },
): string {
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last) return ''
  if (first === last) return fmt.date(last.date, { day: 'numeric', month: 'short' })
  const time = progressTimeSpan(daysBetween(first.date, last.date), locale)
  const by = toShown(last.kind, last.value) - toShown(first.kind, first.value)
  if (Math.abs(by) < 0.05) return t('progress.body.same', { time })
  return t('progress.body.change', { v: signed(by, (size) => `${fmt.num(size, 1)} ${unit(last.kind)}`), time })
}
