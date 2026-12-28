import type { Columns } from './columns'
import { packedTable } from './packedTable'

// carbohydrate without fibre, as on European labels
const COLUMNS: Columns = {
  energy: ['kcal', 'kcal'],
  protein: ['g', 'PROT'],
  carbohydrate: ['g', 'CHO'],
  sugars: ['g', 'SUGAR'],
  fibre: ['g', 'FIBT'],
  // 18:3 as a whole, in food almost all of it alpha-linolenic acid
  fat: ['g', 'FAT'],
  saturated_fat: ['g', 'FASAT'],
  monounsaturated_fat: ['g', 'FAMS'],
  polyunsaturated_fat: ['g', 'FAPU'],
  omega3_ala: ['g', '~F18:3'],
  omega3_epa: ['g', 'F20:5'],
  omega3_dha: ['g', 'F22:6'],
  cholesterol: ['mg', 'CHORL'],
  sodium: ['mg', 'NA'],
  potassium: ['mg', 'K'],
  calcium: ['mg', 'CA'],
  magnesium: ['mg', 'MG'],
  phosphorus: ['mg', 'P'],
  iron: ['mg', 'FE'],
  zinc: ['mg', 'ZN'],
  selenium: ['µg', 'SE'],
  iodine: ['µg', 'ID'],
  // retinol equivalents count carotenoids higher than RAE does
  vitamin_a: ['µg', '~VITA'],
  vitamin_b1: ['mg', 'THIACLHCL'],
  vitamin_b2: ['mg', 'RIBF'],
  vitamin_b3: ['mg', 'NIA'],
  vitamin_b6: ['mg', 'VITB6'],
  vitamin_b9: ['µg', 'FOL'],
  vitamin_b12: ['µg', 'VITB12'],
  vitamin_c: ['mg', 'VITC'],
  vitamin_d: ['µg', 'VITD'],
  vitamin_e: ['mg', 'VITE'],
  water: ['g', 'WATER'],
  alcohol: ['g', 'ALC'],
}

export const readSweden = packedTable({
  id: 'sweden',
  published: '2026-06-29',
  columns: COLUMNS,
  groups: {},
})
