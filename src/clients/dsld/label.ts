import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { LICENSES } from '@/config/licenses'
import { productCode } from '@/domain/barcode'
import type { NutrientCode } from '@/domain/nutrients'
import type { LabelLine, NormalizedSupplement, SupplementForm } from '@/domain/supplements'
import { categoryOfName } from '@/rules/supplements/categoryOfName'
import { labelLine } from '@/rules/supplements/labelLine'
import { nutrientOfName } from '@/rules/supplements/nutrientOfName'

const LONGEST = { name: LETTERS.supplementName, brand: LETTERS.brand, notes: 500 } as const
const NOT_PRESENT = 'NP'

const Text = z.union([z.string(), z.number().transform(String)]).catch('')
const Figure = z.coerce.number().nonnegative().nullable().catch(null)

// What cannot be read is left out, and the rest of the label still counts.
const list = <Item extends z.ZodType>(item: Item): z.ZodType<z.output<Item>[]> =>
  z
    .array(z.unknown())
    .catch([])
    .transform((all) =>
      all.flatMap((one) => {
        const read = item.safeParse(one)
        return read.success ? [read.data] : []
      }),
    )

const Coded = z.object({ langualCodeDescription: Text }).catch({ langualCodeDescription: '' })

interface Row {
  name: string
  category: string
  ingredientGroup: string
  notes: string
  forms: { name: string }[]
  quantity: { servingSizeOrder: number; unit: string; quantity: number | null }[]
  nestedRows: Row[]
}

const Row: z.ZodType<Row> = z.object({
  name: Text,
  category: Text,
  ingredientGroup: Text,
  notes: Text,
  forms: list(z.object({ name: Text })),
  quantity: list(
    z.object({
      servingSizeOrder: z.number().catch(1),
      unit: Text,
      quantity: z.number().nonnegative().nullable().catch(null),
    }),
  ),
  nestedRows: z.lazy(() => list(Row)),
})

// US government work, public domain: https://api.ods.od.nih.gov/dsld/v9/
export const DsldLabel = z.object({
  id: Text,
  fullName: Text,
  brandName: Text,
  upcSku: Text,
  productType: Coded,
  physicalState: Coded,
  servingsPerContainer: Figure,
  servingSizes: list(z.object({ unit: Text, minQuantity: Figure })),
  ingredientRows: list(Row),
})
export type DsldLabel = z.infer<typeof DsldLabel>

const NUTRIENT_CATEGORIES = ['vitamin', 'mineral', 'fat', 'sugar', 'protein', 'carbohydrate', 'fatty acid']

// Their word for a serving and ours, the first that fits.
const SERVING_UNITS: [theirs: RegExp, ours: string][] = [
  [/^gram/, 'g'],
  [/capsule|vegcap/, 'capsule'],
  [/tablet|caplet/, 'tablet'],
  [/softgel/, 'softgel'],
  [/scoop/, 'scoop'],
  [/gumm|chew/, 'gummy'],
  [/teaspoon/, 'tsp'],
  [/^milliliter|^ml$/, 'ml'],
]

const AMOUNT_UNITS: Partial<Record<string, string>> = {
  'Gram(s)': 'g',
  Calorie: 'kcal',
  Calories: 'kcal',
  'Calorie(s)': 'kcal',
  'Calories(s)': 'kcal',
}

const FORMS: [theirs: RegExp, ours: SupplementForm][] = [
  [/powder/, 'powder'],
  [/softgel/, 'softgel'],
  [/capsule/, 'capsule'],
  [/tablet|caplet/, 'tablet'],
  [/liquid/, 'liquid'],
  [/gummy|chew/, 'gummy'],
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null for a label without a number or a name.
export function supplementOf(label: DsldLabel): NormalizedSupplement | null {
  const { id, fullName, productType, physicalState } = label
  if (!id || !fullName) return null
  const [serving] = label.servingSizes
  const servingUnit = serving ? unitOf(serving.unit) : 'serving'
  const servingQuantity = serving?.minQuantity || 1
  const rows = label.ingredientRows.flatMap(withNested).filter((row) => row.ingredientGroup !== 'Header')
  const groups = rows.map((row) => row.ingredientGroup)
  return {
    source: 'dsld',
    sourceId: id,
    brand: label.brandName.slice(0, LONGEST.brand) || null,
    name: fullName.slice(0, LONGEST.name),
    category: categoryOfName({ name: fullName, type: productType.langualCodeDescription, groups }),
    form: firstOf(FORMS, physicalState.langualCodeDescription.toLowerCase()) ?? 'other',
    servingQuantity,
    servingUnit,
    servingWeightG: servingUnit === 'g' ? servingQuantity : null,
    servingsPerContainer: label.servingsPerContainer || null,
    barcode: productCode(label.upcSku)?.main ?? null,
    license: LICENSES.dsld.id,
    attribution: LICENSES.dsld.attribution,
    sourceUrl: `https://dsld.od.nih.gov/label/${id}`,
    ingredients: rows.map(lineOf),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withNested(row: Row): Row[] {
  return [row, ...row.nestedRows.flatMap(withNested)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lineOf(row: Row): LabelLine {
  const { name, notes, forms } = row
  const nutrientCode = nutrientOf(row)
  return labelLine({
    ...amountIn(row),
    name,
    form: forms.map((form) => form.name).join(', ') || null,
    nutrientCode,
    amountBasis: nutrientCode === null ? 'ingredient' : 'nutrient',
    notes: notes.slice(0, LONGEST.notes) || null,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// US labels state a vitamin or mineral as the nutrient itself, with its form in brackets (21 CFR 101.36), so the amount is
// what counts.
function nutrientOf({ name, category, ingredientGroup }: Row): NutrientCode | null {
  const code = nutrientOfName(name, ingredientGroup)
  return code === 'energy' || NUTRIENT_CATEGORIES.includes(category.toLowerCase()) ? code : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of one serving when the label is for several sizes.
function amountIn({ quantity: sizes }: Row): { amount: number | null; unit: string | null } {
  const size = sizes.find(({ servingSizeOrder }) => servingSizeOrder === 1) ?? sizes[0]
  if (!size || size.unit === NOT_PRESENT) return { amount: null, unit: null }
  const unit = size.unit.replace(/[{}]/g, '')
  return { amount: size.quantity, unit: AMOUNT_UNITS[unit] ?? (unit || null) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unitOf(theirs: string): string {
  const word = theirs
    .toLowerCase()
    .replace(/\(s\)$/, '')
    .trim()
  return firstOf(SERVING_UNITS, word) ?? (word || 'serving')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstOf<Ours>(names: [theirs: RegExp, ours: Ours][], word: string): Ours | undefined {
  return names.find(([theirs]) => theirs.test(word))?.[1]
}
