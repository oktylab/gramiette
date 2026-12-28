import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { leastText } from '@/page/format/leastText'

const MACROS = ['protein', 'carbohydrate', 'fat'] as const

// "228 kcal, Protein at least 10 g, Carbs 40 g": only what is known.
export function sumsText(nutrients: NutrientMap, t: T, fmt: Fmt, flags: NutrientFlags = {}): string {
  const { energy } = nutrients
  const macros = MACROS.flatMap((code) => {
    const grams = nutrients[code]
    return grams === undefined
      ? []
      : [`${t(`nutrient.${code}`)} ${leastText(`${fmt.num(grams, 0)} g`, flags[code], t)}`]
  })
  return [...(energy === undefined ? [] : [leastText(fmt.energy(energy), flags.energy, t)]), ...macros].join(', ')
}
