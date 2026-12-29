import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserSettings } from '@/config/settings/app'
import { readings } from '@/contracts/readings'
import { diaryEntries } from '@/contracts/diaryEntries'
import { type PlannedReminder, reminders } from '@/contracts/reminders'
import { targets } from '@/contracts/targets'
import { person } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

const TODAY = '2026-10-19'

describe('ReminderService', () => {
  const app = openApp()

  // a Monday; what Android shows is in the time of the phone
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 9, 19, 12), toFake: ['Date'] }))
  afterEach(() => void vi.useRealTimers())

  const set = (settings: Partial<UserSettings>, facts: Parameters<typeof person>[0] = {}): Promise<string> =>
    person({ ...facts, settings })

  const plan = async (): Promise<PlannedReminder[]> => (await app.ask(reminders.list, {})).items

  const times = async (): Promise<string[]> => (await plan()).map(local)

  function local({ at }: PlannedReminder): string {
    const moment = new Date(at)
    return `${moment.getDate()} ${moment.toTimeString().slice(0, 5)}`
  }

  async function aim(): Promise<void> {
    const body = { effectiveFrom: '2026-10-01', targets: { energy: 2000, protein: 140, water: 2000 } }
    await app.ask(targets.save, { body })
  }

  async function eat(date: string, protein: number, mealSlot = 'lunch'): Promise<void> {
    const custom = { name: 'x', nutrients: { energy: 500, protein } }
    await app.ask(diaryEntries.add, { body: { date, mealSlot, custom, amount: 1, unit: 'serving' } })
  }

  it('plans nothing when nothing is switched on', async () => {
    expect(await plan()).toEqual([])
  })

  it('a meal: at its own time, by its name, on every day it is still empty', async () => {
    await set({
      mealReminders: {
        lunch: { enabled: true, time: '12:30' },
        dinner: { enabled: true, time: '19:30' },
        breakfast: { enabled: false, time: '08:00' },
      },
    })
    const all = await plan()
    expect(all.slice(0, 3).map((item) => [item.kind, item.title, local(item)])).toEqual([
      ['meal', 'Lunch', '19 12:30'],
      ['meal', 'Dinner', '19 19:30'],
      ['meal', 'Lunch', '20 12:30'],
    ])
    expect(all).toHaveLength(28)

    // something in lunch: only lunch is quiet, and only today; a drink fills no meal
    await eat(TODAY, 10)
    await eat(TODAY, 0, 'drinks')
    expect((await plan()).slice(0, 2).map((item) => [item.title, local(item)])).toEqual([
      ['Dinner', '19 19:30'],
      ['Lunch', '20 12:30'],
    ])
  })

  it('a meal: a time that has passed today is for tomorrow', async () => {
    await set({ mealReminders: { breakfast: { enabled: true, time: '12:00' } } })
    expect((await times()).slice(0, 2)).toEqual(['20 12:00', '21 12:00'])
  })

  it('a meal that was removed from the settings says nothing', async () => {
    await set({ mealReminders: { brunch: { enabled: true, time: '12:30' } } })
    expect(await plan()).toEqual([])
  })

  it('weighing: not on a day that has a weight', async () => {
    await set({ weighInReminder: { enabled: true, time: '07:00' } })
    await app.ask(readings.save, { body: { date: '2026-10-20', kind: 'weight', value: 64 } })
    expect((await times())[0]).toBe('21 07:00')
  })

  it.each([
    [{ locale: 'en', unitSystem: 'metric' }, '0.0 l'],
    [{ locale: 'fr', unitSystem: 'metric' }, '0,0 l'],
    [{ locale: 'en', unitSystem: 'imperial' }, '0 fl oz'],
  ] as const)('water: only when a glass behind the share of the day, for three days: %o', async (facts, drank) => {
    await set({ waterReminders: { enabled: true, from: '08:00', to: '20:00', everyMin: 120 } }, facts)
    await aim()
    const items = await plan()
    expect(items.map(local).slice(0, 5)).toEqual(['19 14:00', '19 16:00', '19 18:00', '19 20:00', '20 10:00'])
    expect(new Set(items.map((item) => local(item).split(' ')[0]))).toEqual(new Set(['19', '20', '21']))
    expect(items[0]?.body).toContain(drank)
  })
})
