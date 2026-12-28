import type { Columns } from './columns'
import { packedTable } from './packedTable'

// carbohydrate without fibre, as on European labels; vitamin A in RAE
const COLUMNS: Columns = {
  energy: ['kcal', 'ENERCC'],
  protein: ['g', 'PROT625'],
  carbohydrate: ['g', 'CHO'],
  sugars: ['g', 'SUGAR'],
  starch: ['g', 'STARCH'],
  fibre: ['g', 'FIBT'],
  fat: ['g', 'FAT'],
  saturated_fat: ['g', 'FASAT'],
  monounsaturated_fat: ['g', 'FAMS'],
  polyunsaturated_fat: ['g', 'FAPU'],
  omega3_ala: ['g', 'F18:3CN3'],
  omega3_epa: ['g', 'F20:5CN3'],
  omega3_dha: ['g', 'F22:6CN3'],
  cholesterol: ['mg', 'CHORL'],
  sodium: ['mg', 'NA'],
  potassium: ['mg', 'K'],
  calcium: ['mg', 'CA'],
  magnesium: ['mg', 'MG'],
  phosphorus: ['mg', 'P'],
  iron: ['mg', 'FE'],
  zinc: ['mg', 'ZN'],
  copper: ['µg', 'CU'],
  manganese: ['µg', 'MN'],
  iodine: ['µg', 'ID'],
  vitamin_a: ['µg', 'VITAA'],
  vitamin_b1: ['mg', 'THIA'],
  vitamin_b2: ['mg', 'RIBF'],
  vitamin_b3: ['mg', 'NIA'],
  vitamin_b5: ['mg', 'PANTAC'],
  vitamin_b6: ['µg', 'VITB6'],
  vitamin_b7: ['µg', 'BIOT'],
  vitamin_b9: ['µg', 'FOL'],
  vitamin_b12: ['µg', 'VITB12'],
  vitamin_c: ['mg', 'VITC'],
  vitamin_d: ['µg', 'VITD'],
  vitamin_e: ['mg', 'VITE'],
  vitamin_k: ['µg', 'VITK'],
  water: ['g', 'WATER'],
  alcohol: ['g', 'ALC'],
}

export const readBls = packedTable({
  id: 'bls',
  published: '2025-12-17',
  columns: COLUMNS,
  groups: {
    bakery: ['B', 'D'],
    grains: ['C', 'E'],
    fruit: ['F'],
    vegetables: ['G', 'K'],
    legumes: ['H'],
    dairy: ['M'],
    drinks: ['N', 'P'],
    fats: ['Q'],
    sweets: ['S'],
    fish: ['T'],
    meat: ['U', 'V'],
    coldcuts: ['W'],
    dishes: ['X', 'Y'],
    // sauces, puddings, icings, acids and powders
    none: ['R'],
  },
  // The first letter of its codes is the group; E holds eggs as well as pasta.
  groupOf: ({ id, en }) => {
    const isEgg = /\begg (?!pasta|noodle)/i.test(en) && !/pasta|dumpling|noodle|spaetzle/i.test(en)
    return id.startsWith('E') && isEgg ? 'M' : id[0]
  },
})
