// The way people mostly spread a day, in percent of its energy.
const USUAL = { breakfast: 25, lunch: 35, dinner: 30, snacks: 10 }

// To start from: the usual shares for the usual meals, even ones for others.
export function usualShares(meals: string[]): Record<string, number> {
  const usual = Object.keys(USUAL)
  if (meals.length === usual.length && meals.every((id) => usual.includes(id))) return USUAL
  const each = Math.floor(100 / meals.length / 5) * 5
  const first = 100 - each * (meals.length - 1)
  return Object.fromEntries(meals.map((id, index) => [id, index === 0 ? first : each]))
}
