import { activities } from '@/shared/schemas/activity/activities'
import { days } from '@/shared/schemas/diary/days'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { energy } from '@/shared/schemas/energy/energy'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods } from '@/shared/schemas/foods/foods'
import { goals } from '@/shared/schemas/energy/goals'
import { loggedFoods } from '@/shared/schemas/diary/loggedFoods'
import { history } from '@/shared/schemas/diary/history'
import { profile } from '@/shared/schemas/profile/profile'
import { readings } from '@/shared/schemas/body/readings'
import { recipes } from '@/shared/schemas/foods/recipes'
import { servings } from '@/shared/schemas/foods/servings'
import { targets } from '@/shared/schemas/energy/targets'
import type { TestApp } from '../app'
import { fixesOf } from './fixes'
import { finishWith } from './recording'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FULL = { date: '2026-12-07', that: { from: '2026-12-07', to: '2026-12-07' } }

type Asking = Pick<TestApp, 'ask'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Made {
  bread: string
  recipe: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  await ask(targets.save, { params: { date: '2026-12-01' }, body: { targets: { energy: 2000, protein: 120 } } })
  await ask(goals.add, { query: { date: FULL.date }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 58 } })
  await ask(readings.add, { body: { date: '2026-12-01', kind: 'weight', value: 64 } })
  await ask(readings.add, { body: { date: FULL.date, kind: 'weight', value: 63.4 } })
  await ask(readings.add, { body: { date: FULL.date, kind: 'waist', value: 74 } })
  await ask(favourites.save, { params: { id: oats } })
  const walk = { date: FULL.date, at: `${FULL.date}T17:00:00.000Z` }
  const { id } = (await ask(activities.start, { body: walk })).item
  const times = { at: `${FULL.date}T17:40:00.000Z`, startedAt: walk.at }
  await finishWith(
    { ask },
    { id, ...times },
    fixesOf(600, (t) => ({ north: 1.4 * t })),
  )
  const made = await eat({ ask }, oats)
  await ask(days.change, { params: { date: FULL.date }, body: { status: 'complete', tags: ['salty'], note: 'Out' } })
  return made
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function everything({ ask }: Asking, { bread, recipe }: Made): Promise<Record<string, unknown>> {
  return {
    person: await ask(profile.get, {}),
    day: await ask(diary.get, { params: { date: FULL.date } }),
    bread: await ask(foods.get, { params: { id: bread } }),
    recentFoods: await ask(loggedFoods.recent, {}),
    favourites: await ask(favourites.list, {}),
    servings: await ask(servings.list, {}),
    own: await ask(foods.own, {}),
    recipe: await ask(foods.get, { params: { id: recipe } }),
    weights: await ask(readings.list, { query: { from: '2026-11-01', to: FULL.date, kind: 'weight' } }),
    measurements: await ask(readings.list, { query: { ...FULL.that, kind: 'waist' } }),
    targets: await ask(targets.get, { params: { date: FULL.date } }),
    goals: await ask(goals.list, { query: { date: FULL.date } }),
    activities: await ask(activities.list, { query: FULL.that }),
    days: await ask(days.list, { query: FULL.that }),
    energy: await ask(energy.get, { query: { date: FULL.date } }),
    history: await ask(history.get, { query: { from: '2026-12-01', to: FULL.date } }),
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
  const bread = (await ask(foods.add, { body: { ...own, servings: [] } })).item.id
  const breakfast = { date: FULL.date, mealSlot: 'breakfast', unit: 'g' } as const
  const { item: entry } = await ask(diaryEntries.add, { body: { ...breakfast, foodId: oats, amount: 60 } })
  await ask(diaryEntries.add, { body: { ...breakfast, foodId: bread, amount: 100 } })
  const ingredients = [
    { foodId: oats, amount: 200, unit: 'g' },
    { foodId: bread, amount: 50, unit: 'g' },
  ] as const
  const recipe = (await ask(recipes.add, { body: { name: 'Granola', servings: 2, ingredients: [...ingredients] } }))
    .item.id
  const portion = { foodId: recipe, amount: 1, unit: 'serving', sourceKind: 'recipe' } as const
  await ask(diaryEntries.add, { body: { date: FULL.date, mealSlot: 'snacks', ...portion } })
  await ask(recipes.addEaten, { body: { name: 'Mornings', entryIds: [entry.id] } })
  return { bread, recipe }
}
