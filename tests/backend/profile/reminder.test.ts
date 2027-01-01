import { describe, expect, vi } from 'vitest'
import { type PlannedReminder, reminders } from '@/shared/schemas/profile/reminders'
import type { Sent } from '@/shared/core/endpoint'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { readings } from '@/shared/schemas/body/readings'
import { targets } from '@/shared/schemas/energy/targets'
import { it as base } from '../../plugins/it'
import { record } from '../../plugins/builders/foods'
import { person } from '../../plugins/builders/pastWeeks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('noon', { auto: true }, () => void vi.useFakeTimers({ now: new Date(2026, 9, 19, 12), toFake: ['Date'] }))
  .extend(
    'plan',
    ({ app }) =>
      async (): Promise<PlannedReminder[]> =>
        (await app.ask(reminders.list, {})).items,
  )
  .extend('times', ({ plan }) => async (first: number): Promise<string[]> => {
    return (await plan()).slice(0, first).map(({ at, title }) => {
      const moment = new Date(at)
      return `${title} ${moment.getDate()} ${moment.toTimeString().slice(0, 5)}`
    })
  })
  .extend('adds', ({ app }) => async (entry: Omit<Sent<typeof diaryEntries.add>['body'], 'date'>): Promise<void> => {
    await app.ask(diaryEntries.add, { body: { date: '2026-10-19', ...entry } })
  })
  .extend('drinks', ({ app, adds }) => async (ml: number): Promise<void> => {
    const foodId = await app.stored(record({ name: 'Water', basisUnit: 'ml', nutrients: { energy: 0 } }))
    await adds({ mealSlot: 'drinks', foodId, amount: ml, unit: 'ml' })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what the phone reminds of', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a meal at its time and by its name, for two weeks, until something is in it', async ({
    plan,
    times,
    adds,
  }) => {
    expect(await plan(), 'nothing is switched on').toEqual([])
    const mealReminders = {
      breakfast: { enabled: false, time: '08:00' },
      lunch: { enabled: true, time: '12:30' },
      dinner: { enabled: true, time: '19:30' },
      snacks: { enabled: true, time: '12:00' },
      brunch: { enabled: true, time: '12:30' },
    }
    await person({ settings: { mealReminders } })
    expect(await times(4), 'what is over today comes tomorrow, and brunch is no meal any more').toEqual([
      'Lunch 19 12:30',
      'Dinner 19 19:30',
      'Snacks 20 12:00',
      'Lunch 20 12:30',
    ])
    const all = await plan()
    expect(all, '14 lunches and dinners, 13 snacks').toHaveLength(41)
    expect(all[0]).toMatchObject({ kind: 'meal' })
    const custom = { name: 'Soup', nutrients: { energy: 500, protein: 10 } }
    await adds({ mealSlot: 'lunch', custom, amount: 1, unit: 'serving' })
    expect(await times(2)).toEqual(['Dinner 19 19:30', 'Snacks 20 12:00'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the scale, but not on a day that has a weight', async ({ app, plan, times }) => {
    await person({ settings: { weighInReminder: { enabled: true, time: '07:00' } } })
    await app.ask(readings.add, { body: { date: '2026-10-20', kind: 'weight', value: 64 } })
    const [first] = await plan()
    expect(first).toMatchObject({ kind: 'weigh' })
    expect(await times(1)).toEqual([`${first?.title} 21 07:00`])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is water, when somebody is a glass behind the share of their day, for three days', async ({
    app,
    plan,
    times,
    drinks,
  }) => {
    const waterReminders = { enabled: true, from: '08:00', to: '20:00', everyMin: 120 }
    await person({ settings: { waterReminders } })
    const wants = async (water: number): Promise<void> => {
      const body = { targets: { energy: 2000, protein: 140, water } }
      await app.ask(targets.save, { params: { date: '2026-10-01' }, body })
    }
    const days = async (): Promise<string[]> => (await times(40)).map((time) => time.slice(-8))
    expect(await days(), 'without a target').toEqual([])
    await wants(1500)
    const all = await days()
    expect(all.slice(0, 5)).toEqual(['19 14:00', '19 16:00', '19 18:00', '19 20:00', '20 10:00'])
    expect(new Set(all.map((time) => time.slice(0, 2)))).toEqual(new Set(['19', '20', '21']))
    await wants(1490)
    expect((await days())[4], 'at ten 248 ml behind are no glass').toBe('20 12:00')

    await wants(2000)
    const bodies = [
      [{ locale: 'en', unitSystem: 'metric' }, '0.0 l'],
      [{ locale: 'fr', unitSystem: 'metric' }, '0,0 l'],
      [{ locale: 'en', unitSystem: 'imperial' }, '0 fl oz'],
    ] as const
    for (const [facts, drank] of bodies) {
      await person(facts)
      expect.soft((await plan())[0]?.body, JSON.stringify(facts)).toContain(drank)
    }
    await drinks(1700)
    expect((await days())[0], 'today is as good as done').toBe('19 20:00')
    await drinks(300)
    expect((await days())[0], 'and now it is').toBe('20 10:00')
    await person({ settings: { waterReminders: { ...waterReminders, from: '20:00', to: '08:00' } } })
    expect(await plan(), 'a day that ends before it begins').toEqual([])
  })
})
