import { describe, expect } from 'vitest'
import { targets } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import type { UserSettings } from '@/shared/config/settings/app'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'
import { stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('hoursDrawn', () => (): string => {
  const blocks = [...document.querySelectorAll('[data-meal-day] [aria-label^="Move "]')].map((handle) => {
    const pixels = Number.parseFloat(handle.parentElement?.style.height ?? '')
    return `${handle.getAttribute('aria-label')?.slice('Move '.length)} ${Math.round((pixels / 25) * 100) / 100}`
  })
  return blocks.join(', ')
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of the meals', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names, moves, adds and removes a meal of the day', async ({ app, page }) => {
    await newcomer(app)
    const slots = async (): Promise<string[]> =>
      (await app.ask(profile.get, {})).item.settings.mealSlots.map(({ name, from = '' }) => `${name} ${from}`.trim())
    await page.open('/settings/meals')
    await page.tap('Breakfast')
    await page.type('Name', '')
    await page.tap('Done')
    expect(page.sheet(), 'a meal needs a name').toContain('Starts at')
    await page.type('Name', ' Brunch ')
    await page.tap('Done')
    expect(page.has('Brunch')).toBe(true)
    expect(await slots()).toEqual(['Brunch', 'Lunch', 'Dinner', 'Snacks'])

    await page.tap('Add a meal')
    await page.type('Name', 'Tea')
    await page.tap('Reminder')
    expect(page.has('Reminder, time, 12:30')).toBe(true)
    expect(page.sheet()).toContain('Starts at 18:00 Ends at 21:00 Reminder Only in the Android app')
    await page.tap('Add a meal')
    expect(await slots()).toEqual(['Brunch', 'Lunch', 'Dinner', 'Tea 18:00', 'Snacks'])

    await page.tap('Tea')
    await page.tap('More')
    await page.tap('Remove')
    expect(page.text()).toContain('Tea Removed Undo')
    expect(page.has('Tea')).toBe(false)
    await page.tap('Undo')
    expect(page.has('Tea')).toBe(true)
    await page.tap('Add a meal')
    expect(page.sheet(), 'the later half of the longest one, now the lunch').toContain('Starts at 12:30 Ends at 15:00')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a meal without an hour below the day, and gives it one', async ({ app, page }) => {
    const mealSlots = ['Breakfast', 'Lunch', 'Elevenses', 'Dinner', 'Snacks'].map((name) => ({
      id: name.toLowerCase(),
      name,
    }))
    await newcomer(app, { settings: { mealSlots } })
    await page.open('/settings/meals')
    expect(page.row('Elevenses')).toBe('Not set')
    await page.tap('Elevenses')
    expect(page.sheet(), 'where there is most room').toContain('Starts at 18:00 Ends at 21:00')
    await page.tap('Close')
    expect(page.row('Elevenses'), 'who only looks takes nothing').toBe('Not set')
    await page.tap('Elevenses')
    await page.tap('Done')
    expect((await app.ask(profile.get, {})).item.settings.mealSlots).toContainEqual({
      id: 'elevenses',
      name: 'Elevenses',
      from: '18:00',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves the hour a meal begins at, by finger and by key, and never past its neighbours', async ({
    app,
    page,
    hoursDrawn,
  }) => {
    await newcomer(app)
    await page.open('/settings/meals')
    const slots = async (): Promise<UserSettings['mealSlots']> =>
      (await app.ask(profile.get, {})).item.settings.mealSlots
    const hours = async (): Promise<unknown[]> => (await slots()).map(({ from }) => from)
    const meals = async (): Promise<string[]> => (await slots()).map(({ name }) => name)
    expect(page.text()).toContain('00:00 10:00 15:00 21:00 00:00')
    expect(hoursDrawn()).toBe('Breakfast 10, Dinner 6, Lunch 5, Snacks 3')
    await page.pull('Start of Lunch', 25, () => {
      expect(page.text(), 'shown while it is held, an hour being 25 pixels').toContain('00:00 11:00 15:00 21:00 00:00')
      expect(hoursDrawn(), 'the breakfast grows by what the lunch gives').toBe(
        'Breakfast 11, Dinner 6, Lunch 4, Snacks 3',
      )
    })
    expect(page.text()).toContain('00:00 11:00 15:00 21:00 00:00')
    expect(await hours()).toEqual([undefined, '11:00', undefined, undefined])
    await page.pull('Start of Lunch', 4000)
    expect(page.text(), 'an hour is left before the dinner').toContain('00:00 14:00 15:00 21:00 00:00')
    await page.press('Start of Lunch', 'ArrowUp')
    expect(page.text()).toContain('00:00 13:45 15:00 21:00 00:00')
    await page.pull('Move Lunch', 110, () => {
      expect(page.text(), 'the dinner takes its place, six hours long').toContain('00:00 13:45 19:45 21:00 00:00')
      expect(hoursDrawn(), 'and each keeps its length').toBe('Breakfast 13.75, Dinner 6, Lunch 1.25, Snacks 3')
    })
    expect(await meals(), 'a meal goes behind another one').toEqual(['Breakfast', 'Dinner', 'Lunch', 'Snacks'])
    await page.press('Move Lunch', 'ArrowUp')
    expect(await meals()).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Snacks'])
    await page.press('Move Dinner', 'ArrowDown')
    await page.press('Move Dinner', 'ArrowDown')
    expect(await meals(), 'and stays where the last one is').toEqual(['Breakfast', 'Lunch', 'Snacks', 'Dinner'])
    await page.press('Move Lunch', 'ArrowUp')
    expect(hoursDrawn(), 'three hours go with the breakfast, the night to what is first now').toBe(
      'Breakfast 3, Dinner 6, Lunch 12, Snacks 3',
    )
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of the reminders', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks the phone before the first one, and says where one cannot come', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/notifications')
    expect(page.text(), 'in a browser').toContain('Only in the Android app')
    await page.tap('Water')
    expect(page.text(), 'without a target of water').toContain('Set a water goal first.')
    expect(page.isOn('Water')).toBe(false)

    const phone = stubPhone('LocalNotifications')
    let allowed = 'prompt'
    phone.answers(({ method }) => {
      if (method === 'requestPermissions') allowed = 'granted'
      return { display: allowed, notifications: [] }
    })
    await page.open('/settings/look')
    await page.open('/settings/notifications')
    expect(page.text()).toContain('Reminders Not allowed yet Allow')
    await page.tap(/^Weigh in$/)
    expect(phone.methods()).toContain('requestPermissions')
    expect(page.isOn(/^Weigh in$/)).toBe(true)
    expect(page.text()).not.toContain('Not allowed yet')
    expect((await app.ask(profile.get, {})).item.settings.weighInReminder).toMatchObject({ enabled: true })
    await page.tap('Send a test')
    expect(phone.calls.at(-1)).toMatchObject({ method: 'schedule' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings water between two hours and as often as is chosen', async ({ app, page }) => {
    await newcomer(app)
    await app.ask(targets.save, { params: { date: '2026-12-28' }, body: { targets: { energy: 2000, water: 2100 } } })
    const phone = stubPhone('LocalNotifications')
    let allowed = 'denied'
    phone.answers(() => ({ display: allowed, notifications: [] }))
    await page.open('/settings/notifications')
    expect(page.text()).toContain('Blocked in Android settings')
    allowed = 'granted'
    document.dispatchEvent(new Event('visibilitychange'))
    await page.tap('Water')
    expect(page.text(), 'allowed in the settings meanwhile').not.toContain('Blocked')
    expect(page.isOn('Water')).toBe(true)
    await page.tap(/^Water, From/)
    await page.tap('+ Minute')
    await page.tap('Done')
    await page.tap(/^Water, To/)
    await page.tap('− Minute')
    await page.tap('Done')
    await page.tap('Every')
    expect(page.sheet()).toBe('Every 30 min 1 h 1.5 h 2 h 3 h 4 h 5 h 6 h')
    await page.tap('1.5 h')
    expect(page.row('Every')).toBe('1.5 h')
    const { settings } = (await app.ask(profile.get, {})).item
    expect(settings.waterReminders).toEqual({ enabled: true, from: '09:01', to: '20:59', everyMin: 90 })
    await page.open('/you')
    expect(page.row('Reminders')).toBe('1 on')
  })
})
