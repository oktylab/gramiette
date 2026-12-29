// What a person put in before today, written straight into the open database.
import { eq } from 'drizzle-orm'
import { energy, ReadyEnergy } from '@/contracts/energy'
import { type GoalInput, goals } from '@/contracts/goals'
import { targets } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import type { FoodSnapshot } from '@/domain/food'
import type { TargetSource } from '@/domain/targets'
import { openScope } from '@/entrypoints/api/database'
import { bodyReadings } from '@/models/bodyReadings'
import { diaryEntries } from '@/models/diaryEntries'
import { profiles } from '@/models/profiles'
import { goalWith } from '@/rules/energy/ownPace'
import { ProfileService } from '@/services/profile/ProfileService'
import type { TestApp } from '../app'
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
  const weights = all.flatMap(({ weightKg }, i): (typeof bodyReadings.$inferInsert)[] =>
    weightKg === undefined ? [] : [{ userId, date: addDays(from, i), kind: 'weight', value: weightKg }],
  )
  await (await openScope()).db.insert(bodyReadings).values(weights)
  return all.at(-1)?.trueBurn ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the app says of today, when it knows enough to say all. Another `date` is for a test that sets the clock.
export async function energyToday(app: TestApp, date = TODAY): Promise<ReadyEnergy> {
  return ReadyEnergy.parse(await app.ask(energy.get, { query: { date } }))
}

// The owner's own case: a man of 25, 184 cm and 95 kg. 1980 kcal at rest: x 1.9 for heavy work is 3762, x 1.5 for sitting
// 2970. 0.47 kg a week is half a percent of his weight: 0.47 x 7194 / 7 / 0.76 = 636 kcal less.
export const HEAVY_WORKER = {
  birthYear: Number(TODAY.slice(0, 4)) - 25,
  heightCm: 184,
  everyday: 'heavy',
  trainingDays: 0,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Begins today at 95 kg, with the target the app gives for heavy work: down to 80 kg at the normal pace, or `own`.
export async function heavyWorker(
  app: TestApp,
  own: Partial<GoalInput> = {},
  source: TargetSource = 'setup',
): Promise<ReadyEnergy> {
  await weighed(await person(HEAVY_WORKER), TODAY, 95)
  const normal = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
  await app.ask(goals.save, { query: { date: TODAY }, body: { ...normal, ...own } })
  const { planned } = await energyToday(app)
  await app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: planned, source } })
  return energyToday(app)
}
