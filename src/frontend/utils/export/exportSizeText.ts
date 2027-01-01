import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { formatMegabytes } from '@/frontend/utils/format/formatMegabytes'
import type { T } from '@/shared/i18n/language/translator'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function exportSizeText(bytes: number, t: T, fmt: Pick<FormatFmt, 'num'>): string {
  if (bytes < 1_000_000) return t('you.size.kilobytes', { n: fmt.num(Math.ceil(bytes / 1000), 0) })
  return t('you.maps.size', { n: formatMegabytes(fmt, bytes) })
}
