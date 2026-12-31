import { type ProfileInput, profile } from '@/shared/schemas/profile/profile'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import type { TestApp } from '../app'
import { TODAY } from '../clock'
import { lived, person, weighed } from './pastWeeks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function newcomer(app: TestApp, change: ProfileInput = {}): Promise<string> {
  const id = await person({ sex: 'female', birthYear: 1990, heightCm: 165 })
  await app.ask(profile.change, { body: { ...change, settings: { onboarded: true, ...change.settings } } })
  await weighed(id, TODAY, 70)
  return id
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function planned(app: TestApp, change: ProfileInput = {}): Promise<string> {
  const id = await newcomer(app, change)
  await app.ask(goals.add, {
    query: { date: TODAY },
    body: { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, targetKg: 60 },
  })
  return id
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function losing(
  app: TestApp,
  { days, burn, kcal }: Record<'days' | 'burn' | 'kcal', number>,
): Promise<void> {
  await lived(await person(), { days, burn, deficit: 0 })
  await app.ask(profile.change, { body: { settings: { onboarded: true } } })
  const startedOn = addDays(TODAY, 1 - days)
  const old = { energy: kcal, protein: 130, carbohydrate: 200, fat: 75 }
  await app.ask(targets.save, { params: { date: startedOn }, body: { targets: old, source: 'plan' } })
  await app.ask(goals.add, {
    query: { date: TODAY },
    body: { kind: 'lose', pace: 'normal', pctPerWeek: -0.5, targetKg: 60, startedOn },
  })
}
