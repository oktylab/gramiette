import type { Supplement } from '@/contracts/supplements'
import { hundredths } from '@/domain/numbers'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { unitWord } from '@/page/format/portionWords'

// Not "g", "ml" or a word with a number in it.
const COUNTED = /^[a-zàâéèêëîïôûœ ]{3,}$/i

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "2 capsules", "5 g", "1 scoop" for that many servings.
export function doseText(
  { servingQuantity, servingUnit }: Pick<Supplement, 'servingQuantity' | 'servingUnit'>,
  servings: number,
  t: T,
  fmt: Fmt,
): string {
  const count = hundredths(servings * servingQuantity)
  const unit = unitWord(servingUnit, t)
  return `${fmt.num(count, 2)} ${count > 1 && COUNTED.test(unit) ? plural(unit, t) : unit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function plural(unit: string, t: T): string {
  if (/[sx]$/i.test(unit)) return unit
  if (t('meta.locale') === 'fr') {
    return unit
      .split(' ')
      .map((word) => (/[sx]$/.test(word) ? word : `${word}s`))
      .join(' ')
  }
  return unit.endsWith('y') ? `${unit.slice(0, -1)}ies` : `${unit}s`
}
