// The most letters of a text, for the field it is typed into and for the contract that takes it.
export const LETTERS = {
  displayName: 60,
  foodName: 200,
  brand: 120,
  barcode: 20,
  /** a portion of one's own, such as "my bowl" */
  portion: 40,
  recipeName: 120,
  recipeNotes: 4000,
  savedMeal: 80,
  mealSlot: 40,
  dayNote: 1000,
  supplementName: 200,
  /** one line of a supplement's label */
  ingredient: 160,
} as const
