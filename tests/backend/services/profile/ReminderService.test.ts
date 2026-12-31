import { beforeEach, describe, expect, vi } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { readings } from '@/shared/schemas/body/readings'
import { type PlannedReminder, reminders } from '@/shared/schemas/profile/reminders'
import { targets } from '@/shared/schemas/energy/targets'
import { person } from '../../../plugins/builders/pastWeeks'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'plan',
    ({ app }) =>
      async (): Promise<PlannedReminder[]> =>
        (await app.ask(reminders.list, {})).items,
  )
  .extend('local', () => ({ at }: PlannedReminder): string => {
    const moment = new Date(at)
    return `${moment.getDate()} ${moment.toTimeString().slice(0, 5)}`
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 9, 19, 12), toFake: ['Date'] }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('plans nothing when nothing is switched on', async ({ plan }) => {
    expect(await plan()).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a meal: at its own time, by its name, on every day it is still empty', async ({ app, plan, local }) => {
    await person({
      settings: {
        mealReminders: {
          lunch: { enabled: true, time: '12:30' },
          dinner: { enabled: true, time: '19:30' },
          breakfast: { enabled: false, time: '08:00' },
        },
      },
    })
    const all = await plan()
    expect(all.slice(0, 3).map((item) => [item.kind, item.title, local(item)])).toEqual([
      ['meal', 'Lunch', '19 12:30'],
      ['meal', 'Dinner', '19 19:30'],
      ['meal', 'Lunch', '20 12:30'],
    ])
    expect(all).toHaveLength(28)

    for (const [mealSlot, protein] of Object.entries({ lunch: 10, drinks: 0 })) {
      const custom = { name: 'x', nutrients: { energy: 500, protein } }
      await app.ask(diaryEntries.add, { body: { date: '2026-10-19', mealSlot, custom, amount: 1, unit: 'serving' } })
    }
    expect((await plan()).slice(0, 2).map((item) => [item.title, local(item)])).toEqual([
      ['Dinner', '19 19:30'],
      ['Lunch', '20 12:30'],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a meal: a time that has passed today is for tomorrow', async ({ plan, local }) => {
    await person({ settings: { mealReminders: { breakfast: { enabled: true, time: '12:00' } } } })
    expect((await plan()).slice(0, 2).map(local)).toEqual(['20 12:00', '21 12:00'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a meal that was removed from the settings says nothing', async ({ plan }) => {
    await person({ settings: { mealReminders: { brunch: { enabled: true, time: '12:30' } } } })
    expect(await plan()).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('weighing: not on a day that has a weight', async ({ app, plan, local }) => {
    await person({ settings: { weighInReminder: { enabled: true, time: '07:00' } } })
    await app.ask(readings.add, { body: { date: '2026-10-20', kind: 'weight', value: 64 } })
    expect((await plan()).map(local)[0]).toBe('21 07:00')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [{ locale: 'en', unitSystem: 'metric' }, '0.0 l'],
    [{ locale: 'fr', unitSystem: 'metric' }, '0,0 l'],
    [{ locale: 'en', unitSystem: 'imperial' }, '0 fl oz'],
  ] as const)(
    'water: only when a glass behind the share of the day, for three days: %o',
    async ([facts, drank], { app, plan, local }) => {
      await person({
        ...facts,
        settings: { waterReminders: { enabled: true, from: '08:00', to: '20:00', everyMin: 120 } },
      })
      const body = { targets: { energy: 2000, protein: 140, water: 2000 } }
      await app.ask(targets.save, { params: { date: '2026-10-01' }, body })
      const items = await plan()
      expect(items.map(local).slice(0, 5)).toEqual(['19 14:00', '19 16:00', '19 18:00', '19 20:00', '20 10:00'])
      expect(new Set(items.map((item) => local(item).split(' ')[0]))).toEqual(new Set(['19', '20', '21']))
      expect(items[0]?.body).toContain(drank)
    },
  )
})
