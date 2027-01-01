import { describe, expect, vi } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { targets } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'
import { type PhoneCall, stubPhone } from '../../../plugins/stubs/phone'
import { pausesPassAtOnce } from '../../../plugins/stubs/windowTimers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('hurry', { auto: true }, () => pausesPassAtOnce())
  .extend('weighIn', { weighInReminder: { enabled: true, time: '08:00' } })
  .extend('looksAgain', () => (): void => void document.dispatchEvent(new Event('visibilitychange')))
  .extend('eats', ({ app }) => async (energy: number, protein: number): Promise<void> => {
    const custom = { name: 'Lunch', nutrients: { energy, protein } }
    const entry = { mealSlot: 'lunch', amount: 1, unit: 'serving', sourceKind: 'custom', custom } as const
    await app.ask(diaryEntries.add, { body: { date: '2026-12-28', ...entry } })
  })
  .extend('widget', () => stubPhone('Widget'))
  .extend('onWidget', ({ widget }) => (): object => {
    return widget.calls.findLast(({ method }) => method === 'show')?.options ?? {}
  })
  .extend('reminders', () => {
    const phone = stubPhone('LocalNotifications')
    const answers: Record<string, unknown> = {
      getPending: { notifications: [{ id: 7 }, { id: 4_200_003 }] },
      checkPermissions: { display: 'granted' },
      checkExactNotificationSetting: { exact_alarm: 'granted' },
    }
    phone.answers(({ method }: PhoneCall) => answers[method] ?? {})
    return { ...phone, answers }
  })
  .extend('asksOfThePhone', ({ reminders }) => async (last: string): Promise<PhoneCall[]> => {
    await vi.waitUntil(() => reminders.methods().includes(last))
    return reminders.calls.splice(0)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the widget on the home screen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has what is left of today, and the full target of tomorrow from midnight on', async ({
    app,
    page,
    eats,
    widget,
    onWidget,
    looksAgain,
  }) => {
    await newcomer(app)
    await eats(803, 66.4)
    await page.open('/you')
    await expect.poll(onWidget).toMatchObject({ day: { big: '803', word: 'kcal eaten', line: '66 g' } })
    const body = { targets: { energy: 2100, protein: 150, water: 2400 } }
    await app.ask(targets.save, { params: { date: '2026-12-28' }, body })
    looksAgain()
    await expect
      .poll(onWidget)
      .toMatchObject({ day: { big: '1,297', word: 'kcal left', line: 'Protein 66 g of 150 g' } })
    expect(widget.calls.at(-1)?.options).toMatchObject({
      until: Date.parse('2026-12-29T00:00:00+01:00'),
      next: { big: '2,100', word: 'kcal left', line: 'Protein 0 g of 150 g' },
      add: 'Add',
      scan: 'Scan',
    })
    await eats(1597, 0)
    looksAgain()
    await expect.poll(onWidget).toMatchObject({ day: { big: '300', word: 'kcal over' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows no calories to whoever hides them, and changes when the day of the person ends', async ({
    app,
    page,
    eats,
    widget,
    onWidget,
    looksAgain,
  }) => {
    await newcomer(app, { settings: { showCalories: false, dayStartHour: 4 } })
    await eats(803, 66)
    await page.open('/')
    await expect.poll(onWidget).toMatchObject({ day: { big: '66 g', word: 'Protein', line: '0 l' } })
    await page.tap('Add a drink')
    await page.tap('Glass, 500 ml')
    await expect.poll(onWidget, { message: 'at once with a tap' }).toMatchObject({ day: { line: '0.5 l' } })
    expect(widget.calls.at(-1)?.options).toMatchObject({ until: Date.parse('2026-12-29T04:00:00+01:00') })
    expect(JSON.stringify(widget.calls)).not.toMatch(/kcal|803/)
    widget.calls.length = 0
    vi.useFakeTimers({ now: Date.parse('2026-12-29T01:30:00+01:00'), toFake: ['Date'] })
    looksAgain()
    await expect.poll(onWidget).toMatchObject({ day: { big: '66 g' } })
    expect(widget.calls.at(-1)?.options, 'still the same day').toMatchObject({
      until: Date.parse('2026-12-29T04:00:00+01:00'),
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens the page of the button that was tapped on it', async ({ app, page, widget }) => {
    widget.answers(({ method }) => (method === 'opened' ? { path: '/library' } : {}))
    await newcomer(app)
    await page.open('/you')
    await expect.poll(() => document.title).toBe('Foods and recipes · Gramiette')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the reminders on the phone', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are planned anew in place of the old ones, and those of others stay', async ({
    app,
    page,
    weighIn,
    reminders,
    looksAgain,
    asksOfThePhone,
  }) => {
    await newcomer(app, { settings: weighIn })
    await page.open('/you')
    const [first, second, third] = (await asksOfThePhone('schedule')).filter(
      ({ method }) => !/^(get|check)/.test(method),
    )
    expect(first).toMatchObject({ method: 'cancel', options: { notifications: [{ id: 4_200_003 }] } })
    const mornings = Array.from({ length: 13 }, (_, day) => ({
      id: 4_200_000 + day,
      title: 'Weigh-in',
      body: 'Before breakfast',
      schedule: { at: new Date(Date.UTC(2026, 11, 29 + day, 7)).toISOString(), allowWhileIdle: true },
    }))
    expect(second?.options, 'one for each morning').toEqual({ notifications: mornings })
    expect(third).toBeUndefined()
    looksAgain()
    reminders.answers.checkExactNotificationSetting = { exact_alarm: 'denied' }
    const inexact = (await asksOfThePhone('schedule')).at(-1)
    expect(inexact?.options, 'Android allows no exact alarm').toMatchObject({
      notifications: mornings.map(() => ({ isExactNotification: false })),
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are only taken away when none is planned or the phone allows none', async ({
    app,
    page,
    weighIn,
    reminders,
    looksAgain,
    asksOfThePhone,
  }) => {
    await newcomer(app)
    await page.open('/you')
    expect((await asksOfThePhone('cancel')).map(({ method }) => method)).toEqual(['getPending', 'cancel'])
    reminders.answers.checkPermissions = { display: 'denied' }
    await app.ask(profile.change, { body: { settings: weighIn } })
    looksAgain()
    const asked = await asksOfThePhone('checkPermissions')
    expect(asked.map(({ method }) => method)).toEqual(['getPending', 'cancel', 'checkPermissions'])
  })
})
