import { describe, expect, it } from 'vitest'
import { whenText } from '@/features/supplements/schedule/whenText'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'

const t = translator('en')
const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
const when = (times: string[], days: number[] = []): string => whenText({ times, days, servings: 1 }, t, fmt)

describe('the schedule in words', () => {
  it('names the usual times and leaves the others as they are', () => {
    expect(when(['08:00'])).toBe('every morning')
    expect(when(['08:00', '15:30'])).toBe('morning, 15:30')
    expect(when(['15:30'])).toBe('15:30')
  })

  it('names the days when it is not every day', () => {
    expect(when(['19:00'], [1, 2, 3, 4, 5])).toBe('evening, weekdays')
    expect(when(['19:00'], [0, 6])).toBe('evening, weekends')
    expect(when(['19:00'], [3, 1])).toBe('evening, Mon Wed')
    expect(when(['19:00'], [0, 1, 2, 3, 4, 5, 6])).toBe('every evening')
  })

  it('says when there is none', () => {
    expect(when([])).toBe('no fixed time')
    expect(whenText(null, t, fmt)).toBe('no fixed time')
    expect(when([], [3, 1])).toBe('no fixed time, Mon Wed')
  })
})
