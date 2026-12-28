import { z } from 'zod'
import type { Serving } from '@/domain/food'
import { VOLUME_UNITS } from '@/domain/units'

const LONGEST_LABEL = 80
const DENSITY = { least: 0.2, most: 2.5 } as const
const USUAL = /^1 (cup|medium|slice|piece)\b/i

export const Portion = z.object({
  id: z.number().optional(),
  amount: z.number().optional(),
  value: z.number().optional(),
  modifier: z.string().default(''),
  portionDescription: z.string().default(''),
  gramWeight: z.number(),
  measureUnit: z.object({ name: z.string().nullish() }).optional(),
})
type Portion = z.infer<typeof Portion>

const ML_BY_NAME = new Map(
  Object.entries({
    cup: VOLUME_UNITS.cup,
    tablespoon: VOLUME_UNITS.tbsp,
    tbsp: VOLUME_UNITS.tbsp,
    teaspoon: VOLUME_UNITS.tsp,
    tsp: VOLUME_UNITS.tsp,
    'fl oz': VOLUME_UNITS.fl_oz,
    milliliter: 1,
    ml: 1,
    liter: VOLUME_UNITS.l,
    l: VOLUME_UNITS.l,
  }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first one is the usual one when the USDA says how much people have who did not say.
export function servingsFrom(portions: Portion[]): { servings: Serving[]; defaultServingId: string | null } {
  // the survey's word for it: the portion of that weight is meant
  const usual = portions.findLast(isUnsaid)?.gramWeight
  // "guideline amount per fl oz of beverage" is the milk in a coffee, not a glass of it
  const servings = portions
    .filter((portion) => portion.gramWeight > 0 && !isUnsaid(portion) && !isGuideline(portion))
    .map((portion, i) => ({
      id: `p${portion.id ?? i}`,
      label: (labelOf(portion) || `${portion.gramWeight} g`).slice(0, LONGEST_LABEL),
      quantity: portion.gramWeight,
      unit: 'g' as const,
    }))
  const asUsual = servings.filter(({ quantity }) => quantity === usual)
  const first = asUsual.find(({ label }) => USUAL.test(label)) ?? asUsual[0] ?? servings[0]
  return { servings, defaultServingId: first?.id ?? null }
}

// The survey puts a code in the modifier ("60710") and the words in the description ("1 large"): a code is no label.
const modifierOf = ({ modifier }: Portion): string => (/^\d+$/.test(modifier.trim()) ? '' : modifier)

const isUnsaid = (portion: Portion): boolean =>
  portion.gramWeight > 0 && !modifierOf(portion) && /^quantity not specified$/i.test(portion.portionDescription.trim())

const isGuideline = ({ portionDescription }: Portion): boolean => /^guideline amount/i.test(portionDescription.trim())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function labelOf(portion: Portion): string {
  const words = modifierOf(portion) || portion.portionDescription.trim()
  const saysHowMany = !modifierOf(portion) && /^\d/.test(words)
  const parts = saysHowMany ? [words] : [portion.amount ?? portion.value ?? '', unitOf(portion), words]
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unitOf({ measureUnit }: Portion): string {
  const name = measureUnit?.name ?? ''
  if (name === 'undetermined') return ''
  // the FDA's "reference amount customarily consumed"
  return name === 'RACC' ? 'reference serving' : name
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// g per ml from a measured portion ("1 cup = 244 g"): the USDA weighs them, so it is from data, not assumed. Each set
// writes the unit in another place: Foundation Foods in the unit, SR Legacy in the modifier, the survey as "1 cup".
export function densityOf(portions: Portion[]): number | null {
  const densities = portions.flatMap((portion) => {
    const ml = mlOf(portion)
    return ml && portion.gramWeight > 0 ? portion.gramWeight / ml : []
  })
  const likely = densities.find((density) => density > DENSITY.least && density < DENSITY.most)
  return likely === undefined ? null : Math.round(likely * 1000) / 1000
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null for a portion that is no volume, "cup, chopped" among them: chopped, a food takes more room than it has.
function mlOf(portion: Portion): number | null {
  const [, count, words = ''] = /^(\d+) ([a-z ]+)$/.exec(portion.portionDescription.toLowerCase()) ?? []
  const unit = unitOf(portion).toLowerCase()
  const names = unit ? [unit] : [portion.modifier.toLowerCase(), words]
  const [ml] = names.flatMap((name) => ML_BY_NAME.get(name) ?? [])
  const howMany = portion.amount ?? portion.value ?? Number(count)
  return ml && howMany > 0 ? howMany * ml : null
}
