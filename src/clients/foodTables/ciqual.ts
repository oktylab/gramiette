import { z } from 'zod'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { type Columns, readValues } from './columns'
import { groupIn, type Groups } from './groups'
import type { ReadFood } from './packedTable'
import { tableFood } from './tableFood'

const PUBLISHED = '2025-11-03'

// Component numbers of the table. Energy is the figure of EU rule 1169/2011, the one on labels. Carbohydrate is without
// fibre, niacin without tryptophan, vitamin A in retinol equivalents (beta-carotene / 12), vitamin K is K1 like USDA's.
const COLUMNS: Columns = {
  energy: ['kcal', '328'],
  protein: ['g', '25000'],
  carbohydrate: ['g', '31000'],
  sugars: ['g', '32000'],
  starch: ['g', '33110'],
  fibre: ['g', '34100'],
  fat: ['g', '40000'],
  saturated_fat: ['g', '40302'],
  monounsaturated_fat: ['g', '40303'],
  polyunsaturated_fat: ['g', '40304'],
  omega3_ala: ['g', '41833'],
  omega3_epa: ['g', '42053'],
  omega3_dha: ['g', '42263'],
  cholesterol: ['mg', '75100'],
  sodium: ['mg', '10110'],
  potassium: ['mg', '10190'],
  calcium: ['mg', '10200'],
  magnesium: ['mg', '10120'],
  phosphorus: ['mg', '10150'],
  iron: ['mg', '10260'],
  zinc: ['mg', '10300'],
  copper: ['mg', '10290'],
  manganese: ['mg', '10251'],
  selenium: ['µg', '10340'],
  iodine: ['µg', '10530'],
  vitamin_a: ['µg', '51104'],
  vitamin_b1: ['mg', '56100'],
  vitamin_b2: ['mg', '56200'],
  vitamin_b3: ['mg', '56310'],
  vitamin_b5: ['mg', '56400'],
  vitamin_b6: ['mg', '56500'],
  vitamin_b9: ['µg', '56702', '56700'],
  vitamin_b12: ['µg', '56600'],
  vitamin_c: ['mg', '55100'],
  vitamin_d: ['µg', '52100'],
  vitamin_e: ['mg', '71010', '53100'],
  vitamin_k: ['µg', '54101'],
  water: ['g', '400'],
  alcohol: ['g', '60000'],
}

const GROUPS: Groups = {
  vegetables: ['vegetables', 'potatoes and other tubers', 'seaweed'],
  fruit: ['fruits'],
  legumes: ['legumes', 'plant-based alternatives to meat products'],
  nuts: ['nuts and seeds'],
  grains: ['pasta, rice and grains', 'flours', 'breakfast cereals'],
  bakery: ['breads and similar', 'pastry dough', 'Viennese pastries', 'sweet biscuits', 'cakes and pastry'],
  dairy: ['milk', 'dairy products', 'cheese and similar', 'cream and similar', 'eggs'],
  meat: ['cooked meat', 'raw meat', 'other meat products'],
  coldcuts: ['delicatessen meat and similar'],
  fish: ['fish, cooked', 'fish, raw', 'seafood, cooked', 'seafood, raw', 'fish products'],
  dishes: ['mixed salads', 'dishes', 'pizzas, crepe and pies', 'sandwiches', 'savoury pastries and other starters'],
  soups: ['soups', 'sauces', 'condiments'],
  snacks: ['savoury biscuits', 'cereal bars'],
  sweets: [
    'sugars and honey',
    'chocolate and chocolate products',
    'non-chocolate confectionery',
    'jam',
    'ice cream',
    'sorbet',
    'frozen desserts',
    'ice cream and sorbet',
  ],
  fats: ['butters', 'vegetable oils', 'margarines', 'fish oils', 'other fats'],
  spices: ['salts', 'spices', 'herbs'],
  drinks: ['water', 'non-alcoholic beverages', 'alcoholic beverages'],
  baby: ['baby milk and beverages', 'baby dishes', 'baby deserts', 'baby biscuits and cereals'],
  none: ['cooking aids', 'foods for particular nutritional uses', 'ingredients for vegetarian', 'plant-based spreads'],
}

const CiqualFood = z.object({
  code: z.string(),
  fr: z.string(),
  en: z.string(),
  group: z.string().nullable(),
  icon: z.enum(FOOD_ICONS),
  values: z.record(z.string(), z.string()),
})

// Null for a food without a known energy value: it could not be counted.
export const readCiqual: ReadFood = (raw) => {
  const { code, fr, en, group, icon, values } = CiqualFood.parse(raw)
  const read = readValues(COLUMNS, values)
  if (read.nutrients.energy === undefined || !fr) return null
  return tableFood('ciqual', read, {
    sourceId: code,
    name: fr,
    names: { fr, ...(en ? { en } : {}) },
    category: groupIn('ciqual', GROUPS, group),
    icon,
    language: 'fr',
    sourceUpdatedAt: new Date(PUBLISHED),
  })
}
