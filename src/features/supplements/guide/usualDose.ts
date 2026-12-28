import type { GuideEntry } from '@/contracts/supplementGuide'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

// "3 to 5 g", "0.1 g/kg".
export function usualDose(
  { min, max, unit, perKg }: NonNullable<GuideEntry['dose']>,
  t: T,
  fmt: Pick<Fmt, 'num'>,
): string {
  const least = fmt.num(min, 2)
  const amount = min === max ? least : t('supplements.range', { min: least, max: fmt.num(max, 2) })
  return `${amount} ${perKg ? `${unit}/kg` : unit}`
}
