import { describe, expect, it as base } from 'vitest'
import { keptSilent } from '@/rules/days/keptSilent'

/** `now`: the reminders of today's version; `quiet(from, to, enabled)`: what an older one had stored */
const it = base
  .extend('now', {
    waterReminders: { enabled: true, from: '09:00', to: '21:00', everyMin: 120 },
    weighInReminder: { enabled: true, time: '07:00' },
    mealReminders: { dinner: { enabled: true, time: '22:30' }, lunch: { enabled: true, time: '12:30' } },
  })
  .extend('quiet', () => (from: string, to: string, enabled = true): object => ({ quietHours: { enabled, from, to } }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('keptSilent, what the quiet hours of an older version kept silent', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays silent, over midnight too, and the rest goes on', ({ now, quiet }) => {
    expect(keptSilent(quiet('22:00', '07:00'), now)).toEqual({
      ...now,
      mealReminders: { dinner: { enabled: false, time: '22:30' }, lunch: { enabled: true, time: '12:30' } },
    })
    // the first minute counts, the last does not
    expect(keptSilent(quiet('12:30', '14:00'), now)?.mealReminders).toMatchObject({ lunch: { enabled: false } })
    expect(keptSilent(quiet('11:00', '12:30'), now)?.mealReminders).toMatchObject({ lunch: { enabled: true } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['20:00', '10:00', { from: '10:00', to: '20:00' }],
    ['08:00', '22:00', { enabled: false }],
    ['22:00', '07:00', {}],
  ] as const)('water keeps the hours outside %s to %s', ([from, to, changed], { now, quiet }) => {
    expect(keptSilent(quiet(from, to), now)?.waterReminders).toEqual({ ...now.waterReminders, ...changed })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing where there were none, or they were off', ({ now, quiet }) => {
    for (const stored of [{}, null, quiet('22:00', '07:00', false)]) expect(keptSilent(stored, now)).toBeNull()
    expect(keptSilent(quiet('08:00', '08:00'), now)).toEqual(now)
  })
})
