import { describe, expect, it } from 'vitest'
import { APP_SETTINGS } from '@/config/settings/app'
import { remindersOn } from '@/features/you/reminders/remindersOn'

const at = (enabled: boolean): { enabled: boolean; time: string } => ({ enabled, time: '08:00' })

describe('how many reminders are on', () => {
  it('none at first', () => {
    expect(remindersOn(APP_SETTINGS.defaults)).toBe(0)
  })

  it('counts each one, but not that of a meal that was removed', () => {
    const settings = {
      ...APP_SETTINGS.defaults,
      weeklySummary: true,
      logReminder: at(true),
      mealReminders: { breakfast: at(true), lunch: at(false), gone: at(true) },
    }
    expect(remindersOn(settings)).toBe(3)
  })
})
