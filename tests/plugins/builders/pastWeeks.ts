import type { TargetSource } from '@/shared/enums/energy'
import { eq } from 'drizzle-orm'
import { energy, ReadyEnergy } from '@/shared/schemas/energy/energy'
import { type GoalInput, goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { addDays, yearOf } from '@/shared/utils/days'
import { openDatabase } from '@/backend/entrypoints/api/http/OpenDatabase'
import { diaryEntries } from '@/backend/database/tables/diaryEntries'
import { profiles } from '@/backend/database/tables/profiles'
import { records } from '@/backend/database/tables/records'
import { goalWith } from '@/frontend/utils/energy/energyOwnPace'
import type { DataOf } from '@/backend/schemas/profile/recordData'
import { ProfileService } from '@/backend/services/profile/ProfileService'
import type { TestApp } from '../app'
import { TODAY } from '../clock'
import { snapshotOf } from './diary'
import { type Life, live } from './people'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function person(facts: Partial<typeof profiles.$inferInsert> = {}): Promise<string> {
  const scope = await openDatabase.scope()
  const { id } = await scope.use(ProfileService).get()
  await scope.db
    .update(profiles)
    .set({
      sex: 'male',
      birthYear: yearOf(TODAY) - 30,
      heightCm: 180,
      everyday: 'sitting',
      trainingDays: 0,
      lifeStage: 'none',
      measuredRestingKcal: null,
      ...facts,
    })
    .where(eq(profiles.id, id))
  return id
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const weightOf = (value: number): DataOf<'weight'> => ({
  kind: 'weight',
  value,
  note: null,
  source: 'typed',
  sourceApp: null,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function weighed(userId: string, date: string, weightKg: number): Promise<void> {
  await (await openDatabase.scope()).db.insert(records).values({ userId, date, data: weightOf(weightKg) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
            name: 'All of it',
            amount: 1,
            unit: 'serving',
            nutrients: { energy },
            snapshot: snapshotOf({ source: 'custom', name: 'All of it', basisUnit: 'serving', nutrients: { energy } }),
          },
        ],
  )
  await (await openDatabase.scope()).db.insert(diaryEntries).values(entries)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function lived(userId: string, life: Life & { days: number }): Promise<number> {
  const from = addDays(TODAY, 1 - life.days)
  const all = live(5, life)
  await ate(
    userId,
    from,
    all.slice(0, -1).map(({ intake }) => (intake === undefined ? null : Math.round(intake))),
  )
  const weights = all.flatMap(({ weightKg }, i): (typeof records.$inferInsert)[] =>
    weightKg === undefined ? [] : [{ userId, date: addDays(from, i), data: weightOf(weightKg) }],
  )
  await (await openDatabase.scope()).db.insert(records).values(weights)
  return all.at(-1)?.trueBurn ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function energyToday(app: TestApp): Promise<ReadyEnergy> {
  return ReadyEnergy.parse(await app.ask(energy.get, { query: { date: TODAY } }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const HEAVY_WORKER = {
  birthYear: yearOf(TODAY) - 25,
  heightCm: 184,
  everyday: 'heavy',
  trainingDays: 0,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function heavyWorker(
  app: TestApp,
  own: Partial<GoalInput> = {},
  source: TargetSource = 'setup',
): Promise<ReadyEnergy> {
  await weighed(await person(HEAVY_WORKER), TODAY, 95)
  const normal = goalWith('normal', { kind: 'lose', targetKg: 80 }, 95, 'metric')
  await app.ask(goals.add, { query: { date: TODAY }, body: { ...normal, ...own } })
  const { planned } = await energyToday(app)
  await app.ask(targets.save, { params: { date: TODAY }, body: { targets: planned, source } })
  return energyToday(app)
}
