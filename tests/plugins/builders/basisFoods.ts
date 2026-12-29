// Foods of which only the amounts matter: one by weight, one by volume, one that is only counted.
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

// a jar of 350 g, a spoon of 16 g
export const peanutButter: NutritionBasis = {
  basisUnit: 'g',
  nutrients: { energy: 600, protein: 25, fat: 50, carbohydrate: 12, sugars: 0 },
  servings: [
    { id: 'jar', label: '1 small jar', quantity: 170, unit: 'g' },
    { id: 'spoon', label: '1 spoon', quantity: 16, unit: 'g' },
  ],
  defaultServingId: 'spoon',
  packageQuantity: { quantity: 350, unit: 'g' },
}

// 0.92 g in a ml
export const oliveOil: NutritionBasis = { basisUnit: 'ml', nutrients: { energy: 828, fat: 92 }, density: 0.92 }

export const multivitamin: NutritionBasis = {
  basisUnit: 'serving',
  nutrients: { vitamin_c: 80, zinc: 10 },
  servings: [{ id: 'daily', label: '3 gummies', quantity: 1, unit: 'serving' }],
}
