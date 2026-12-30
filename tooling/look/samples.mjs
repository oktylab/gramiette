import { fillActivities } from './activities.mjs'

// The person in the pictures and films, and what they ate.
const DAY_MS = 86_400_000
const MINUTE_MS = 60_000
const DAYS = 30

const PERSON = {
  locale: 'en',
  theme: 'dark',
  sex: 'male',
  birthYear: 1998,
  heightCm: 178,
  everyday: 'mixed',
  trainingDays: 3,
  settings: { onboarded: true },
}

const TARGETS = { energy: 1850, protein: 130, carbohydrate: 230, fat: 45 }

const MENU = {
  breakfast: [food('Oats, dry', 80, [379, 13.2, 67.7, 6.5, 10.1]), food('Milk, half fat', 300, [47, 3.4, 4.8, 1.6, 0])],
  lunch: [
    food('Chicken breast, grilled', 180, [165, 31, 0, 3.6, 0]),
    food('Rice, cooked', 250, [130, 2.7, 28, 0.3, 0.4]),
  ],
  dinner: [
    food('Lentil soup with vegetables and olive oil', 450, [78, 4.6, 10.8, 2, 3.1]),
    food('Bread, wholemeal', 120, [247, 13, 41, 3.4, 7]),
  ],
  snacks: [food('Yoghurt, plain', 200, [61, 3.5, 4.7, 3.3, 0])],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A month, with the id of a recipe: weighed every day, one day logged only in part, and today still open.
export async function fillMonth(app, looks) {
  await app.call('/me')
  await app.call('/me', 'PATCH', { ...PERSON, ...looks })
  await app.call('/goals', 'PUT', { kind: 'lose', pctPerWeek: -0.5, targetKg: 76 })
  const targets = { ...TARGETS, fibre: 30, water: 2400 }
  await app.call('/me/targets', 'PUT', { effectiveFrom: daysAgo(DAYS), targets })
  const ids = await saveFoods(app, Object.values(MENU).flat())
  for (let ago = DAYS; ago >= 0; ago--) {
    await app.call('/readings', 'POST', { date: daysAgo(ago), kind: 'weight', value: weightOn(ago) })
    for (const slot of mealsOn(ago)) await eat(app, { ago, slot, ids })
  }
  const recipe = await cook(app, ids)
  await fillActivities(app)
  return { recipe }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One that is a line of its own in the diary, whose id it answers, and one that goes in food by food.
async function cook(app, ids) {
  const grams = (name, amount) => ({ foodId: ids[name], amount, unit: 'g' })
  const curry = [grams('Chicken breast, grilled', 450), grams('Rice, cooked', 540)]
  const { recipe } = await app.call('/recipes', 'POST', { name: 'Chicken and rice', servings: 3, ingredients: curry })
  const oats = [grams('Oats, dry', 60), grams('Milk, half fat', 200)]
  await app.call('/recipes', 'POST', { name: 'Usual breakfast', servings: 1, split: true, ingredients: oats })
  return recipe.id
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Just enough for screens that have something on them.
export async function fillBreakfast(app) {
  const date = daysAgo(0)
  await app.call('/me')
  await app.call('/me', 'PATCH', PERSON)
  await app.call('/me/targets', 'PUT', { effectiveFrom: date, targets: TARGETS })
  const foods = ['Oats', 'Milk', 'Rice'].map((name) => food(name, 100, [200, 9, 30, 4]))
  for (const foodId of Object.values(await saveFoods(app, foods)))
    await app.call('/diary/entries', 'POST', { date, mealSlot: 'breakfast', amount: 100, unit: 'g', foodId })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function eat(app, { ago, slot, ids }) {
  for (const { name, amount } of MENU[slot])
    await app.call('/diary/entries', 'POST', {
      date: daysAgo(ago),
      mealSlot: slot,
      amount: Math.round(amount * (1 + Math.sin(ago * 2.1) * 0.15)),
      unit: 'g',
      foodId: ids[name],
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function saveFoods(app, foods) {
  const ids = {}
  for (const { name, nutrients } of foods)
    ids[name] = (await app.call('/foods', 'POST', { name, basisUnit: 'g', nutrients })).food.id
  return ids
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mealsOn(ago) {
  if (ago === 0) return ['breakfast', 'lunch']
  return ago === 9 ? ['breakfast'] : Object.keys(MENU)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function weightOn(ago) {
  return Math.round((82.4 - (DAYS - ago) * 0.055 + Math.sin(ago * 1.7) * 0.5) * 10) / 10
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The day as the person's own clock has it.
export function daysAgo(days) {
  const now = new Date()
  return new Date(now - days * DAY_MS - now.getTimezoneOffset() * MINUTE_MS).toISOString().slice(0, 10)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `per100` in the order energy, protein, carbohydrate, fat, fibre.
function food(name, amount, [energy, protein, carbohydrate, fat, fibre]) {
  return { name, amount, nutrients: { energy, protein, carbohydrate, fat, fibre } }
}
