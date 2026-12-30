import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import type { Span } from './range'
import { spanDates } from './spanDates'

export function spanWords(span: Span, fmt: Fmt, t: T): string {
  const [from, to] = spanDates(span, fmt)
  return from === to ? to : t('progress.range.span', { from, to })
}
