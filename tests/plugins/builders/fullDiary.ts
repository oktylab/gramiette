import { activities } from '@/contracts/activities'
import { readings } from '@/contracts/readings'
import { days } from '@/contracts/days'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { energy } from '@/contracts/energy'
import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { goals } from '@/contracts/goals'
import { habits } from '@/contracts/habits'
import { history } from '@/contracts/history'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { servings } from '@/contracts/servings'
import { targets } from '@/contracts/targets'
import type { TestApp } from '../app'
import { fixesOf } from './fixes'

const DATE = '2026-12-07'
const THAT_DAY = { from: DATE, to: DATE }

type Asking = Pick<TestApp, 'ask'>

/** the ids of what the person made */
export interface Made {
  bread: string
  recipe: string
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
      settings: { onboarded: true, dayStartHour: 3 },
    },
  })
  await ask(targets.save, { body: { effectiveFrom: '2026-12-01', targets: { energy: 2000, protein: 120 } } })
  await ask(goals.save, { query: { date: DATE }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 58 } })
  await ask(readings.save, { body: { date: '2026-12-01', kind: 'weight', value: 64 } })
  await ask(readings.save, { body: { date: DATE, kind: 'weight', value: 63.4 } })
  await ask(readings.save, { body: { date: DATE, kind: 'waist', value: 74 } })
  await ask(favourites.save, { params: { foodId: oats } })
  const walk = { date: DATE, at: `${DATE}T17:00:00.000Z` }
  const { id } = (await ask(activities.start, { body: walk })).item
  await ask(activities.finish, {
    params: { id },
    body: { at: `${DATE}T17:40:00.000Z`, fixes: fixesOf(600, (t) => ({ north: 1.4 * t })) },
  })
  const made = await eat({ ask }, oats)
  await ask(days.save, { params: { date: DATE }, body: { status: 'complete', tags: ['salty'], note: 'Out' } })
  return made
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The answers of every screen, by what they are.
export async function everything({ ask }: Asking, { bread, recipe }: Made): Promise<Record<string, unknown>> {
  return {
    person: await ask(profile.get, {}),
    day: await ask(diary.day, { params: { date: DATE } }),
    bread: await ask(foods.get, { params: { id: bread } }),
    recentFoods: await ask(habits.recent, {}),
    favourites: await ask(favourites.list, {}),
    servings: await ask(servings.list, {}),
    recipes: await ask(recipes.list, {}),
    recipe: await ask(recipes.get, { params: { id: recipe } }),
    weights: await ask(readings.list, { query: { from: '2026-11-01', to: DATE, kind: 'weight' } }),
    measurements: await ask(readings.list, { query: { ...THAT_DAY, kind: 'waist' } }),
    targets: await ask(targets.get, { query: { date: DATE } }),
    goals: await ask(goals.list, { query: { date: DATE } }),
    activities: await ask(activities.list, { query: THAT_DAY }),
    days: await ask(days.list, { query: THAT_DAY }),
    energy: await ask(energy.get, { query: { date: DATE } }),
    history: await ask(history.get, { query: { from: '2026-12-01', to: DATE } }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function eat({ ask }: Asking, oats: string): Promise<Made> {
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
  const recipe = (await ask(recipes.save, { body: { name: 'Granola', servings: 2, ingredients: [...ingredients] } }))
    .recipe.id
  const portion = { recipeId: recipe, amount: 1, unit: 'serving', sourceKind: 'recipe' } as const
  await ask(diaryEntries.add, { body: { date: DATE, mealSlot: 'snacks', ...portion } })
  await ask(recipes.saveEaten, { body: { name: 'Mornings', entryIds: [entry.id] } })
  return { bread, recipe }
}
