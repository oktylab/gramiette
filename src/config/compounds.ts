import type { NutrientCode } from '@/domain/nutrients'

export interface Compound {
  /** kept with the lines of a label, so it never changes */
  id: string
  name: string
  /** with the water in it: calcium citrate with four waters holds less calcium than without */
  formula: string
  nutrient: NutrientCode
  /** the formula of what counts as the nutrient */
  part: string
}

type Form = [id: string, name: string, formula: string]

// 500 mg of magnesium citrate are not 500 mg of magnesium. The weight of a compound becomes that of its nutrient only for
// one of these, chosen by the person, and the result is marked as calculated.
export const COMPOUNDS: Compound[] = [
  ...formsOf('magnesium', 'Mg', [
    ['magnesium_oxide', 'Magnesium oxide', 'MgO'],
    ['magnesium_citrate', 'Magnesium citrate (trimagnesium dicitrate, anhydrous)', 'Mg3(C6H5O7)2'],
    ['magnesium_bisglycinate', 'Magnesium bisglycinate', 'Mg(C2H4NO2)2'],
    ['magnesium_chloride_hexahydrate', 'Magnesium chloride hexahydrate', 'MgCl2·6H2O'],
    ['magnesium_carbonate', 'Magnesium carbonate', 'MgCO3'],
  ]),
  ...formsOf('zinc', 'Zn', [
    ['zinc_gluconate', 'Zinc gluconate (anhydrous)', 'C12H22O14Zn'],
    ['zinc_picolinate', 'Zinc picolinate', 'Zn(C6H4NO2)2'],
    ['zinc_oxide', 'Zinc oxide', 'ZnO'],
    ['zinc_bisglycinate', 'Zinc bisglycinate', 'Zn(C2H4NO2)2'],
  ]),
  ...formsOf('calcium', 'Ca', [
    ['calcium_carbonate', 'Calcium carbonate', 'CaCO3'],
    ['calcium_citrate_tetrahydrate', 'Calcium citrate tetrahydrate', 'Ca3(C6H5O7)2·4H2O'],
  ]),
  ...formsOf('iron', 'Fe', [
    ['ferrous_bisglycinate', 'Ferrous bisglycinate', 'Fe(C2H4NO2)2'],
    ['ferrous_sulfate_heptahydrate', 'Ferrous sulfate heptahydrate', 'FeSO4·7H2O'],
    ['ferrous_fumarate', 'Ferrous fumarate', 'C4H2FeO4'],
  ]),
  ...formsOf('potassium', 'K', [
    ['potassium_citrate_monohydrate', 'Potassium citrate monohydrate', 'K3C6H5O7·H2O'],
    ['potassium_chloride', 'Potassium chloride', 'KCl'],
  ]),
  ...formsOf('sodium', 'Na', [['sodium_chloride', 'Sodium chloride (salt)', 'NaCl']]),
  ...formsOf('creatine', 'C4H9N3O2', [
    ['creatine_monohydrate', 'Creatine monohydrate', 'C4H9N3O2·H2O'],
    ['creatine_hcl', 'Creatine hydrochloride', 'C4H9N3O2·HCl'],
  ]),
]

function formsOf(nutrient: NutrientCode, part: string, forms: Form[]): Compound[] {
  return forms.map(([id, name, formula]) => ({ id, name, formula, nutrient, part }))
}
