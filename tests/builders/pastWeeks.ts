// What a person put in before today, written straight into the open database.
import { eq } from 'drizzle-orm'
import { addDays } from '@/domain/days'
import type { FoodSnapshot } from '@/domain/food'
import type { NutrientMap } from '@/domain/nutrients'
import type { SupplementSnapshot } from '@/domain/supplements'
import { openScope } from '@/entrypoints/api/database'
import { bodyReadings } from '@/models/bodyReadings'
import { diaryEntries } from '@/models/diaryEntries'
import { profiles } from '@/models/profiles'
import { supplementIntakes } from '@/models/supplementIntakes'
import { ProfileService } from '@/services/profile/ProfileService'
import { type Life, live } from './people'

export const TODAY = new Date().toISOString().slice(0, 10)

const THIRTY = Number(TODAY.slice(0, 4)) - 30

// At 80 kg the first guess is 2670 kcal: 10 x 80 + 6.25 x 180 - 5 x 30 + 5 = 1780 at rest, x 1.5 for sitting.
const SITTING_MAN = {
  sex: 'male',
  birthYear: THIRTY,
  heightCm: 180,
  everyday: 'sitting',
  trainingDays: 0,
  lifeStage: 'none',
  measuredRestingKcal: null,
} as const

const MEAL: FoodSnapshot = {
  foodId: null,
  source: 'custom',
  sourceId: null,
  name: 'All of it',
  brand: null,
  basisUnit: 'serving',
  nutrients: {},
  flags: {},
  density: null,
  servings: [],
  defaultServingId: null,
  packageQuantity: null,
  license: null,
  attribution: null,
  capturedFrom: null,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function person(facts: Partial<typeof profiles.$inferInsert> = {}): Promise<string> {
  const scope = await openScope()
  const { id } = await scope.use(ProfileService).get()
  await scope.db
    .update(profiles)
    .set({ ...SITTING_MAN, ...facts })
    .where(eq(profiles.id, id))
  return id
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function weighed(userId: string, date: string, weightKg: number): Promise<void> {
  await (await openScope()).db.insert(bodyReadings).values({ userId, date, kind: 'weight', value: weightKg })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One entry a day, the first on `from`; null is a day without any.
export async function ate(userId: string, from: string, kcal: (number | null)[]): Promise<void> {
  const entries = kcal.flatMap((energy, i): (typeof diaryEntries.$inferInsert)[] =>
    energy === null
      ? []
      : [
          {
            userId,
            date: addDays(from, i),
            mealSlot: 'lunch',
            sourceKind: 'custom',
            name: MEAL.name,
            amount: 1,
            unit: 'serving',
            nutrients: { energy },
            snapshot: { ...MEAL, nutrients: { energy } },
          },
        ],
  )
  await (await openScope()).db.insert(diaryEntries).values(entries)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The last weeks of a simulated person, today without food yet. Answers what they really burn by now.
export async function lived(userId: string, life: Life & { days: number }): Promise<number> {
  const from = addDays(TODAY, 1 - life.days)
  const all = live(5, life)
  await ate(
    userId,
    from,
    all.slice(0, -1).map(({ intake }) => (intake === undefined ? null : Math.round(intake))),
  )
  for (const [i, { weightKg }] of all.entries())
    if (weightKg !== undefined) await weighed(userId, addDays(from, i), weightKg)
  return all.at(-1)?.trueBurn ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tookCreatine(userId: string, date: string): Promise<void> {
  return took(userId, date, { creatine: 5 })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function took(
  userId: string,
  date: string,
  nutrients: NutrientMap,
  countsTowardTotals = true,
): Promise<void> {
  const snapshot: SupplementSnapshot = {
    supplementId: '00000000-0000-4000-8000-000000000001',
    brand: null,
    name: 'Powder',
    category: 'other',
    servingQuantity: 1,
    servingUnit: 'scoop',
    servingWeightG: 5,
    barcode: null,
    source: 'user',
    license: '',
    ingredients: [],
  }
  const intake = { userId, date, servings: 1, countsTowardTotals, nutrients, snapshot }
  await (await openScope()).db.insert(supplementIntakes).values(intake)
}
