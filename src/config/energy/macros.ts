// Protein, fat, fibre and water in the targets the app proposes. Grams per kg that a person may choose are
// settings. One line each: unit, then source; "ours" is our own estimate, no study gives it.
export const MACROS = {
  /** training days a week from which the protein rules count someone as training; ours */
  trainsFrom: 2,
  /** g of fat a day per kg; ours, inside the usual range for lifters (iraki2019) */
  fatAuto: 0.8,
  /** least share of energy from fat; efsa2010fats */
  fatLeast: 0.2,
  /** most share of energy from fat; efsa2010fats */
  fatMost: 0.35,
  /** most share of energy from saturated fat; who2023sfa */
  saturatedMost: 0.1,
  /** g of fibre per 1,000 kcal; the US and Canadian reference value */
  fibrePer1000: 14,
  /** g of fibre a day, at least; efsa2010fibre, who2023carbs */
  fibreLeast: 25,
  /** g of fibre a day the app asks for at most, however much is eaten; ours, for comfort */
  fibreMost: 45,
  /** ml of water a day per kg, for larger bodies; a common habit, not a proven rule */
  waterPerKg: 30,
}
