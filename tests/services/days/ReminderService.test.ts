import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserSettings } from '@/config/settings/app'
import { bodyWeights } from '@/contracts/bodyWeights'
import { diaryEntries } from '@/contracts/diaryEntries'
import { type PlannedReminder, reminders } from '@/contracts/reminders'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { targets } from '@/contracts/targets'
import { person, took } from '../../builders/pastWeeks'
import { typedIn } from '../../builders/supplements'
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

  it('protein: today, when it is well short on a day with food', async () => {
    await set({ proteinNudge: { enabled: true, time: '19:00' } })
    await aim()
    expect(await plan()).toEqual([])
    await eat(TODAY, 60)
    const items = await plan()
    expect(items.map(({ kind }) => kind)).toEqual(['protein'])
    expect(items.map(local)).toEqual(['19 19:00'])
    expect(items[0]?.body).toContain('80')
    await eat(TODAY, 60)
    expect(await plan()).toEqual([])
  })

  it('protein: a shake that counts is part of it', async () => {
    const userId = await set({ proteinNudge: { enabled: true, time: '19:00' } })
    await aim()
    await eat(TODAY, 60)
    await took(userId, TODAY, { protein: 24 }, false)
    // 140 - 60
    expect((await plan())[0]?.body).toContain('80')
    await took(userId, TODAY, { protein: 24 })
    // 140 - 60 - 24
    expect((await plan())[0]?.body).toContain('56')
  })

  it('protein: silent from 80 % of the target on', async () => {
    await set({ proteinNudge: { enabled: true, time: '19:00' } })
    await aim()
    // 79.3 % of 140
    await eat(TODAY, 111)
    expect(await plan()).toHaveLength(1)
    await eat(TODAY, 1)
    expect(await plan()).toEqual([])
  })

  it('log: every evening of the next two weeks, not today once something is logged', async () => {
    await set({ logReminder: { enabled: true, time: '20:00' } })
    const evenings = await times()
    expect(evenings.slice(0, 2)).toEqual(['19 20:00', '20 20:00'])
    expect(evenings).toHaveLength(14)
    await eat(TODAY, 1)
    expect((await times())[0]).toBe('20 20:00')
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

  it('a meal: a time that has passed today is for tomorrow, and quiet hours count', async () => {
    await set({
      mealReminders: { breakfast: { enabled: true, time: '12:00' }, dinner: { enabled: true, time: '22:30' } },
      quietHours: { enabled: true, from: '22:00', to: '07:00' },
    })
    expect((await times()).slice(0, 2)).toEqual(['20 12:00', '21 12:00'])
  })

  it('a meal that was removed from the settings says nothing', async () => {
    await set({ mealReminders: { brunch: { enabled: true, time: '12:30' } } })
    expect(await plan()).toEqual([])
  })

  it('weighing: not on a day that has a weight', async () => {
    await set({ weighInReminder: { enabled: true, time: '07:00' } })
    await app.ask(bodyWeights.save, { body: { date: '2026-10-20', weightKg: 64 } })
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

  it('supplements: each time of the day once, with every name due then', async () => {
    for (const [name, supplementTimes] of [
      ['Zinc', ['21:00']],
      ['Magnesium', ['08:00', '21:00']],
    ] as const) {
      const { supplement } = await app.ask(supplements.save, { body: typedIn(name, []) })
      const schedule = { times: [...supplementTimes], days: [], servings: 1 }
      await app.ask(stack.save, { body: { supplementId: supplement.id, schedule } })
    }
    await set({ supplementReminders: true })
    const first = (await plan()).slice(0, 2)
    expect(first.map((item) => [local(item), item.body.split(', ').sort()])).toEqual([
      ['19 21:00', ['Magnesium', 'Zinc']],
      ['20 08:00', ['Magnesium']],
    ])
  })

  it.each([
    ['monday', ['25 19:00', '1 19:00']],
    ['sunday', ['24 19:00', '31 19:00']],
  ] as const)('the week on the evening before a new one begins on %s', async (weekStart, evenings) => {
    await set({ weeklySummary: true, weekStart })
    await aim()
    await eat(TODAY, 130)
    const items = await plan()
    expect(items.map(({ kind }) => kind)).toEqual(['week', 'week'])
    expect(items.map(local)).toEqual(evenings)
    expect(items[0]?.body).toContain('500')
  })

  it('the week is the seven days that are over, not the evening it is told on', async () => {
    // a Sunday
    vi.setSystemTime(new Date(2026, 9, 25, 12))
    await set({ weeklySummary: true, weekStart: 'monday' })
    for (const date of ['2026-10-18', '2026-10-19', '2026-10-24', '2026-10-25']) await eat(date, 100)
    expect((await plan())[0]?.body).toContain('3 of 7')
    // the target is only there from now on
    await aim()
    expect((await plan())[0]?.body).toContain('0 days')
  })

  it('protein: says nothing when no food states it', async () => {
    await set({ proteinNudge: { enabled: true, time: '19:00' } })
    await aim()
    const custom = { name: 'x', nutrients: { energy: 500 } }
    await app.ask(diaryEntries.add, { body: { date: TODAY, mealSlot: 'lunch', custom, amount: 1, unit: 'serving' } })
    expect(await plan()).toEqual([])
  })

  it('quiet hours keep it silent, over midnight too', async () => {
    await set({
      logReminder: { enabled: true, time: '22:30' },
      weighInReminder: { enabled: true, time: '07:00' },
      quietHours: { enabled: true, from: '22:00', to: '07:00' },
    })
    expect(new Set((await plan()).map(({ kind }) => kind))).toEqual(new Set(['weigh']))
  })
})
