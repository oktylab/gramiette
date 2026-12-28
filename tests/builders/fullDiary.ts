import { bodyWeights } from '@/contracts/bodyWeights'
import { days } from '@/contracts/days'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { energy } from '@/contracts/energy'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { habits } from '@/contracts/habits'
import { history } from '@/contracts/history'
import { intakes } from '@/contracts/intakes'
import { measurements } from '@/contracts/measurements'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { savedMeals } from '@/contracts/savedMeals'
import { servings } from '@/contracts/servings'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { targets } from '@/contracts/targets'
import type { TestApp } from '../support/openApp'

const DATE = '2026-12-07'
const THAT_DAY = { from: DATE, to: DATE }

type Asking = Pick<TestApp, 'ask'>

/** the ids of what the person made */
export interface Made {
  bread: string
  recipe: string
  supplement: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Something of every kind a person can put in. The catalogue has to have oats.
export async function fillDiary({ ask }: Asking): Promise<Made> {
  const oats = (await ask(foods.list, { query: { q: 'oats' } })).items[0]?.id ?? ''
  await ask(profile.change, {
    body: {
      displayName: 'Mina',
      sex: 'female',
      birthYear: 1995,
      heightCm: 168,
      settings: { weeklySummary: true, dayStartHour: 3 },
    },
  })
  await ask(targets.save, { body: { effectiveFrom: '2026-12-01', targets: { energy: 2000, protein: 120 } } })
  await ask(goals.save, { query: { date: DATE }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 58 } })
  await ask(bodyWeights.save, { body: { date: '2026-12-01', weightKg: 64 } })
  await ask(bodyWeights.save, { body: { date: DATE, weightKg: 63.4 } })
  await ask(measurements.save, { body: { date: DATE, kind: 'waist', value: 74 } })
  await ask(favourites.save, { params: { foodId: oats } })
  const supplement = await takeZinc({ ask })
  const made = await eat({ ask }, oats)
  await ask(days.save, { params: { date: DATE }, body: { status: 'complete', tags: ['salty'], note: 'Out' } })
  return { ...made, supplement }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The answers of every screen, by what they are.
export async function everything(
  { ask }: Asking,
  { bread, recipe, supplement }: Made,
): Promise<Record<string, unknown>> {
  return {
    person: await ask(profile.get, {}),
    day: await ask(diary.day, { params: { date: DATE } }),
    bread: await ask(foods.get, { params: { id: bread } }),
    recentFoods: await ask(habits.recent, {}),
    favourites: await ask(favourites.list, {}),
    servings: await ask(servings.list, {}),
    recipes: await ask(recipes.list, {}),
    recipe: await ask(recipes.get, { params: { id: recipe } }),
    savedMeals: await ask(savedMeals.list, {}),
    supplement: await ask(supplements.get, { params: { id: supplement } }),
    stack: await ask(stack.list, { query: { date: DATE } }),
    intakes: await ask(intakes.list, { query: THAT_DAY }),
    weights: await ask(bodyWeights.list, { query: { from: '2026-11-01', to: DATE } }),
    measurements: await ask(measurements.list, { query: THAT_DAY }),
    targets: await ask(targets.get, { query: { date: DATE } }),
    goals: await ask(goals.list, { query: { date: DATE } }),
    days: await ask(days.list, { query: THAT_DAY }),
    energy: await ask(energy.get, { query: { date: DATE } }),
    history: await ask(history.get, { query: { from: '2026-12-01', to: DATE } }),
  }
}

async function eat({ ask }: Asking, oats: string): Promise<Pick<Made, 'bread' | 'recipe'>> {
  const own = {
    name: 'My bread',
    barcode: '4006381333931',
    basisUnit: 'g',
    nutrients: { energy: 250 },
  } as const
  const bread = (await ask(foods.save, { body: { ...own, servings: [] } })).food.id
  const breakfast = { date: DATE, mealSlot: 'breakfast', unit: 'g' } as const
  const { entry } = await ask(diaryEntries.add, { body: { ...breakfast, foodId: oats, amount: 60 } })
  await ask(diaryEntries.add, { body: { ...breakfast, foodId: bread, amount: 100 } })
  const ingredients = [
    { foodId: oats, amount: 200, unit: 'g' },
    { foodId: bread, amount: 50, unit: 'g' },
  ] as const
  const recipe = (await ask(recipes.create, { body: { name: 'Granola', servings: 2, ingredients: [...ingredients] } }))
    .recipe.id
  const portion = { recipeId: recipe, amount: 1, unit: 'serving', sourceKind: 'recipe' } as const
  await ask(diaryEntries.add, { body: { date: DATE, mealSlot: 'snacks', ...portion } })
  await ask(savedMeals.save, { body: { name: 'Mornings', entryIds: [entry.id] } })
  return { bread, recipe }
}

async function takeZinc({ ask }: Asking): Promise<string> {
  const tablet = {
    name: 'Zinc',
    category: 'mineral',
    form: 'tablet',
    servingQuantity: 1,
    servingUnit: 'tablet',
  } as const
  const { supplement } = await ask(supplements.save, { body: { ...tablet, ingredients: [] } })
  const schedule = { times: ['08:00'], days: [], servings: 1 }
  await ask(stack.save, { body: { supplementId: supplement.id, schedule } })
  await ask(intakes.save, { body: { supplementId: supplement.id, servings: 1, date: DATE } })
  return supplement.id
}
