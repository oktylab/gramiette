import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { readings } from '@/shared/schemas/body/readings'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { profile } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import { type MealSlot, MENU, PERSON, RECIPES, SAMPLE_DAYS, type SampleFood, TARGETS } from '../config/samples'
import { fillActivities } from './fillActivities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type FoodIds = Map<string, string>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function fillMonth(): Promise<{ recipe: string }> {
  await ask(profile.get, {})
  await ask(profile.change, { body: PERSON })
  await ask(goals.add, { query: {}, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 76 } })
  await ask(targets.save, { params: { date: daysAgo(SAMPLE_DAYS) }, body: { targets: TARGETS } })
  const ids = await saveFoods(Object.values(MENU).flat())
  for (let ago = SAMPLE_DAYS; ago >= 0; ago--) {
    await ask(readings.add, { body: { date: daysAgo(ago), kind: 'weight', value: weightOn(ago) } })
    for (const slot of mealsOn(ago)) await eat({ ago, slot, ids })
  }
  const [recipe = ''] = await saveRecipes(ids)
  await fillActivities()
  return { recipe }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function saveFoods(menu: SampleFood[]): Promise<FoodIds> {
  const ids: FoodIds = new Map()
  for (const { name, nutrients } of menu) {
    const { item } = await ask(foods.add, { body: { name, basisUnit: 'g', nutrients } })
    ids.set(name, item.id)
  }
  return ids
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function saveRecipes(ids: FoodIds): Promise<string[]> {
  const saved: string[] = []
  for (const { parts, ...said } of RECIPES) {
    const ingredients = parts.map(({ of, amount }) => ({ foodId: ids.get(of), amount, unit: 'g' }))
    const { item } = await ask(recipes.add, { body: { ...said, ingredients } })
    saved.push(item.id)
  }
  return saved
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function eat({ ago, slot, ids }: { ago: number; slot: MealSlot; ids: FoodIds }): Promise<void> {
  for (const { name, amount } of MENU[slot])
    await ask(diaryEntries.add, {
      body: {
        date: daysAgo(ago),
        mealSlot: slot,
        amount: Math.round(amount * (1 + Math.sin(ago * 2.1) * 0.15)),
        unit: 'g',
        foodId: ids.get(name),
      },
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mealsOn(ago: number): MealSlot[] {
  if (ago === 0) return ['breakfast', 'lunch']
  return ago === 9 ? ['breakfast'] : ['breakfast', 'lunch', 'dinner', 'snacks']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const weightOn = (ago: number): number =>
  Math.round((82.4 - (SAMPLE_DAYS - ago) * 0.055 + Math.sin(ago * 1.7) * 0.5) * 10) / 10

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const daysAgo = (days: number): string => addDays(clockCalendar.localISO(), -days)
