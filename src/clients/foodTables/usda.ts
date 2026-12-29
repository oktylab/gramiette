import { z } from 'zod'
import { LETTERS } from '@/config/letters'
import { LICENSES } from '@/config/licenses'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { isNutrientCode, type NutrientCode, type NutrientFlags, type NutrientMap, unitOf } from '@/domain/nutrients'
import { convertNutrientMass, kjToKcal, parseNutrientUnit } from '@/domain/units'
import { energyLooksInconsistent } from '@/rules/nutrients/energyLooksInconsistent'
import type { Values } from './columns'
import { groupIn, type Groups } from './groups'
import type { ReadFood } from './packedTable'
import { tableFood } from './tableFood'
import { densityOf, Portion, servingsFrom } from './usdaPortions'

const ENERGY_IN_KJ = 1062

// The numbers of the USDA for a nutrient, the preferred one first.
const NUMBERS: Partial<Record<NutrientCode, number[]>> = {
  energy: [1008, 2048, 2047],
  protein: [1003],
  carbohydrate: [1005, 1050],
  fat: [1004, 1085],
  fibre: [1079],
  sugars: [2000, 1063],
  starch: [1009],
  saturated_fat: [1258],
  monounsaturated_fat: [1292],
  polyunsaturated_fat: [1293],
  trans_fat: [1257],
  omega3_ala: [1404],
  omega3_epa: [1278],
  omega3_dha: [1272],
  cholesterol: [1253],
  sodium: [1093],
  potassium: [1092],
  calcium: [1087],
  magnesium: [1090],
  phosphorus: [1091],
  iron: [1089],
  zinc: [1095],
  copper: [1098],
  manganese: [1101],
  selenium: [1103],
  iodine: [1100],
  vitamin_a: [1106],
  vitamin_b1: [1165],
  vitamin_b2: [1166],
  vitamin_b3: [1167],
  vitamin_b5: [1170],
  vitamin_b6: [1175],
  vitamin_b7: [1176],
  vitamin_b9: [1190, 1177],
  vitamin_b12: [1178],
  vitamin_c: [1162],
  vitamin_d: [1114],
  vitamin_e: [1109],
  vitamin_k: [1185],
  water: [1051],
  alcohol: [1018],
  caffeine: [1057],
}

const GROUPS: Groups = {
  vegetables: ['Vegetables and Vegetable Products'],
  fruit: ['Fruits and Fruit Juices'],
  legumes: ['Legumes and Legume Products'],
  nuts: ['Nut and Seed Products'],
  grains: ['Cereal Grains and Pasta', 'Breakfast Cereals'],
  bakery: ['Baked Products'],
  dairy: ['Dairy and Egg Products'],
  meat: ['Beef Products', 'Pork Products', 'Poultry Products', 'Lamb, Veal, and Game Products'],
  coldcuts: ['Sausages and Luncheon Meats'],
  fish: ['Finfish and Shellfish Products'],
  dishes: ['Restaurant Foods', 'Fast Foods', 'Meals, Entrees, and Side Dishes'],
  soups: ['Soups, Sauces, and Gravies'],
  snacks: ['Snacks'],
  sweets: ['Sweets'],
  fats: ['Fats and Oils'],
  spices: ['Spices and Herbs'],
  drinks: ['Beverages'],
  baby: ['Baby Foods'],
  none: ['American Indian/Alaska Native Foods'],
}

const Measured = z.object({
  nutrient: z.object({ id: z.number(), unitName: z.string() }),
  amount: z.number().optional(),
})
const FdcFood = z.object({
  fdcId: z.number(),
  ndbNumber: z.number().optional(),
  dataType: z.string().default(''),
  description: z.string().min(1),
  publicationDate: z.string().optional(),
  foodCategory: z.object({ description: z.string() }).optional(),
  icon: z.enum(FOOD_ICONS),
  foodNutrients: z.array(Measured),
  foodPortions: z.array(Portion).default([]),
})
type FdcFood = z.infer<typeof FdcFood>

const BY_NUMBER = new Map(
  Object.entries(NUMBERS).flatMap(([code, numbers]) =>
    isNutrientCode(code) ? numbers.map((number, rank) => [number, { code, rank }] as const) : [],
  ),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const readUsda: ReadFood = (raw) => {
  // Foundation Foods come as they are downloaded, with gaps in their list
  if (raw === null) return null
  const food = FdcFood.parse(raw)
  const values = valuesOf(food)
  const { nutrients } = values
  return tableFood('usda', values, {
    sourceId: keyOf(food),
    name: food.description.slice(0, LETTERS.foodName),
    category: groupIn('usda', GROUPS, food.foodCategory?.description),
    icon: food.icon,
    ...servingsFrom(food.foodPortions),
    density: densityOf(food.foodPortions),
    attribution: `${LICENSES.usda.attribution} ${food.dataType}`.trim(),
    sourceUrl: `https://fdc.nal.usda.gov/food-details/${food.fdcId}/nutrients`,
    qualityFlags: [
      ...(Object.keys(nutrients).length ? [] : ['no_nutrition_data']),
      ...(energyLooksInconsistent(nutrients) ? ['energy_inconsistent'] : []),
    ],
    sourceUpdatedAt: food.publicationDate ? new Date(food.publicationDate) : null,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Its FDC ID is no key: the USDA gives a food a new one whenever the record changes, while the NDB number stays with the
// food. Survey foods have no NDB number.
function keyOf({ ndbNumber, fdcId }: FdcFood): string {
  return ndbNumber ? String(ndbNumber) : `fdc${fdcId}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf({ foodNutrients }: FdcFood): Values {
  const nutrients: NutrientMap = {}
  const flags: NutrientFlags = {}
  const rankOf = new Map<NutrientCode, number>()
  for (const { nutrient, amount } of foodNutrients) {
    const { code, rank } = BY_NUMBER.get(nutrient.id) ?? {}
    if (!code || rank === undefined || amount === undefined || (rankOf.get(code) ?? Infinity) <= rank) continue
    const value = inOurUnit(code, nutrient.unitName, amount)
    if (value === null) continue
    nutrients[code] = value
    rankOf.set(code, rank)
  }
  const kj = foodNutrients.findLast(({ nutrient }) => nutrient.id === ENERGY_IN_KJ && /^kj$/i.test(nutrient.unitName))
  if (nutrients.energy === undefined && kj?.amount !== undefined) {
    nutrients.energy = kjToKcal(kj.amount)
    flags.energy = 'derived'
  }
  return { nutrients, flags }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inOurUnit(code: NutrientCode, theirs: string, amount: number): number | null {
  const unit = parseNutrientUnit(theirs)
  const ours = unitOf(code)
  if (amount < 0 || unit === null || unit === 'kj') return null
  if (ours === 'kcal' || unit === 'kcal') return ours === unit ? amount : null
  return convertNutrientMass(amount, unit, ours)
}
