import { describe, expect, it } from 'vitest'
import { olderSettings, weekOf } from '@/rules/energy/olderSettings'

const TWICE = { enabled: true, source: 'weekdays', weekdays: [2, 6], extraKcal: 250 } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function week(over: object, energy = 2000): ReturnType<typeof weekOf> {
  const { schedule } = olderSettings({ dayTargets: { ...TWICE, ...over } })
  if (!schedule) throw new Error('no schedule')
  return weekOf(schedule, energy)
}

describe('training days of an older version', () => {
  it('become an amount for each weekday, with the energy each had', () => {
    // 2 x 250 over 5 days
    expect(week({})).toEqual({ weekdayKcal: [-100, -100, 250, -100, -100, -100, 250], trainingDays: 2 })
  })

  it('leave a rest day the three quarters it had', () => {
    // Sunday would have had to give 1800
    expect(week({ weekdays: [1, 2, 3, 4, 5, 6], extraKcal: 300 })).toEqual({
      weekdayKcal: [-500, 300, 300, 300, 300, 300, 300],
      trainingDays: 6,
    })
  })

  it('changed nothing on seven days or on none', () => {
    expect(week({ weekdays: [0, 1, 2, 3, 4, 5, 6] })).toEqual({ weekdayKcal: null, trainingDays: 7 })
    expect(week({ weekdays: [] })).toEqual({ weekdayKcal: null, trainingDays: null })
  })

  it('stay as typed where each day had its amount, and say nothing of training', () => {
    const perDay = [300, -50, -50, -50, -50, -50, -50]
    expect(week({ source: 'custom', perDay })).toEqual({ weekdayKcal: perDay, trainingDays: null })
    expect(week({ source: 'custom' })).toEqual({ weekdayKcal: null, trainingDays: null })
  })

  it('are nothing to keep when they were off, or are something else', () => {
    for (const dayTargets of [{ ...TWICE, enabled: false }, 'often', undefined])
      expect(olderSettings({ dayTargets }).schedule).toBeNull()
    expect(olderSettings(null)).toEqual({ isFromDri: false, schedule: null })
  })
})
