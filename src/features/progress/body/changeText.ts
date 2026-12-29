import { daysBetween } from '@/domain/days'
import { timeSpan } from '@/features/progress/dateWords'
import { signed } from '@/features/progress/signed'
import type { TapeUnits } from '@/features/progress/tapeUnits'
import type { Measurement } from '@/features/progress/useMeasurements'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

// What happened between the first and the last measurement, or the day of the only one. The oldest comes first.
export function changeText(
  items: Measurement[],
  { toShown, unit }: TapeUnits,
  t: T,
  { fmt, locale }: { fmt: Pick<Fmt, 'num' | 'date'>; locale: string },
): string {
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last) return ''
  if (first === last) return fmt.date(last.date, { day: 'numeric', month: 'short' })
  const time = timeSpan(daysBetween(first.date, last.date), locale)
  const by = toShown(last.kind, last.value) - toShown(first.kind, first.value)
  if (Math.abs(by) < 0.05) return t('progress.body.same', { time })
  return t('progress.body.change', { v: signed(by, (size) => `${fmt.num(size, 1)} ${unit(last.kind)}`), time })
}
