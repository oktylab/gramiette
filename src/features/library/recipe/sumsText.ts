import { MACRO_CODES, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import type { T } from '@/i18n'
import { leastText } from '@/page/format/amountText'
import type { Fmt } from '@/page/format/makeFormat'

export function sumsText(nutrients: NutrientMap, t: T, fmt: Fmt, flags: NutrientFlags = {}): string {
  const { energy } = nutrients
  const macros = MACRO_CODES.flatMap((code) => {
    const grams = nutrients[code]
    return grams === undefined
      ? []
      : [`${t(`nutrient.${code}`)} ${leastText(`${fmt.num(grams, 0)} g`, flags[code], t)}`]
  })
  return [...(energy === undefined ? [] : [leastText(fmt.energy(energy), flags.energy, t)]), ...macros].join(', ')
}
