import type { Compound } from '@/contracts/supplements'

export const COMPOUNDS: Compound[] = [
  {
    id: 'magnesium_citrate',
    name: 'Magnesium citrate (trimagnesium dicitrate, anhydrous)',
    formula: 'x',
    nutrient: 'magnesium',
    fraction: 0.16,
  },
  { id: 'magnesium_bisglycinate', name: 'Magnesium bisglycinate', formula: 'x', nutrient: 'magnesium', fraction: 0.14 },
  { id: 'zinc_oxide', name: 'Zinc oxide', formula: 'x', nutrient: 'zinc', fraction: 0.8 },
]
