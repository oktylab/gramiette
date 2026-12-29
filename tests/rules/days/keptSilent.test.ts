import { describe, expect, it } from 'vitest'
import { keptSilent } from '@/rules/days/keptSilent'

const at = (time: string, enabled = true): { enabled: boolean; time: string } => ({ enabled, time })
const water = { enabled: true, from: '09:00', to: '21:00', everyMin: 120 }
const NOW = {
  waterReminders: water,
  weighInReminder: at('07:00'),
  mealReminders: { dinner: at('22:30'), lunch: at('12:30') },
}
const quiet = (from: string, to: string, enabled = true): object => ({ quietHours: { enabled, from, to } })

describe('what the quiet hours of an older version kept silent', () => {
  it('stays silent, over midnight too, and the rest goes on', () => {
    expect(keptSilent(quiet('22:00', '07:00'), NOW)).toEqual({
      ...NOW,
      mealReminders: { dinner: at('22:30', false), lunch: at('12:30') },
    })
    // the first minute counts, the last does not
    expect(keptSilent(quiet('12:30', '14:00'), NOW)?.mealReminders).toMatchObject({ lunch: { enabled: false } })
    expect(keptSilent(quiet('11:00', '12:30'), NOW)?.mealReminders).toMatchObject({ lunch: { enabled: true } })
  })

  it.each([
    ['20:00', '10:00', { ...water, from: '10:00', to: '20:00' }],
    ['08:00', '22:00', { ...water, enabled: false }],
    ['22:00', '07:00', water],
  ])('water keeps the hours outside %s to %s', (from, to, waterReminders) => {
    expect(keptSilent(quiet(from, to), NOW)?.waterReminders).toEqual(waterReminders)
  })

  it('is nothing where there were none, or they were off', () => {
    for (const stored of [{}, null, quiet('22:00', '07:00', false)]) expect(keptSilent(stored, NOW)).toBeNull()
    expect(keptSilent(quiet('08:00', '08:00'), NOW)).toEqual(NOW)
  })
})
