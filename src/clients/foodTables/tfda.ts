import { type Columns, readValues } from './columns'
import { packedTable } from './packedTable'

const COLUMNS: Columns = {
  // energy with fibre at 2 kcal per g, as on Taiwan's labels; carbohydrate with fibre in it, like the USDA's
  energy: ['kcal', '修正熱量'],
  protein: ['g', '粗蛋白'],
  carbohydrate: ['g', '總碳水化合物'],
  sugars: ['g', '糖質總量'],
  fibre: ['g', '膳食纖維'],
  fat: ['g', '粗脂肪'],
  saturated_fat: ['g', '飽和脂肪'],
  monounsaturated_fat: ['mg', '脂肪酸M總量'],
  polyunsaturated_fat: ['mg', '脂肪酸P總量'],
  trans_fat: ['mg', '反式脂肪'],
  omega3_ala: ['mg', '~次亞麻油酸(18:3)'],
  omega3_epa: ['mg', '廿碳五烯酸(20:5)'],
  omega3_dha: ['mg', '廿二碳六烯酸(22:6)'],
  cholesterol: ['mg', '膽固醇'],
  sodium: ['mg', '鈉'],
  potassium: ['mg', '鉀'],
  calcium: ['mg', '鈣'],
  magnesium: ['mg', '鎂'],
  phosphorus: ['mg', '磷'],
  iron: ['mg', '鐵'],
  zinc: ['mg', '鋅'],
  copper: ['mg', '銅'],
  manganese: ['mg', '錳'],
  vitamin_a: ['µg', '~視網醇當量(RE)'],
  vitamin_b1: ['mg', '維生素B1'],
  vitamin_b2: ['mg', '維生素B2'],
  vitamin_b3: ['mg', '菸鹼素'],
  vitamin_b6: ['mg', '維生素B6'],
  vitamin_b9: ['µg', '葉酸'],
  vitamin_b12: ['µg', '維生素B12'],
  vitamin_c: ['mg', '維生素C'],
  vitamin_d: ['µg', '維生素D總量(ug)'],
  vitamin_e: ['mg', 'α-維生素E當量(α-TE)'],
  water: ['g', '水分'],
  alcohol: ['g', '酒精含量'],
}

// Vitamin K is stated in three forms, and their sum nowhere.
const VITAMIN_K = ['維生素K1', '維生素K2(MK-4)', '維生素K2(MK-7)']

export const readTfda = packedTable({
  id: 'tfda',
  published: '2026-10-05',
  columns: COLUMNS,
  groups: {
    vegetables: ['Vegetables', 'Mushrooms', 'Algae'],
    fruit: ['Fruit'],
    legumes: ['Legumes'],
    nuts: ['Nuts and seeds'],
    grains: ['Cereals', 'Starches'],
    bakery: ['Pastry and snacks'],
    dairy: ['Dairy', 'Eggs'],
    meat: ['Meat'],
    fish: ['Fish and seafood'],
    dishes: ['Prepared foods'],
    sweets: ['Sugars'],
    fats: ['Oils and fats'],
    spices: ['Seasonings and spices'],
    drinks: ['Beverages'],
  },
  read: ({ values }) => {
    // the plain figure, for the few foods without the one that counts fibre
    const energy = values['修正熱量'] ?? values['熱量']
    const { nutrients, flags } = readValues(COLUMNS, energy ? { ...values, 修正熱量: energy } : values)
    const forms = VITAMIN_K.flatMap((column) => (values[column] === undefined ? [] : Number(values[column])))
    if (forms.length) nutrients.vitamin_k = forms.reduce((sum, form) => sum + form, 0)
    if (forms.length && forms.length < VITAMIN_K.length) flags.vitamin_k = 'partial'
    return { nutrients, flags }
  },
})
