import { describe, expect, it } from 'vitest'
import { scheduleOf } from '@/features/supplements/schedule/scheduleOf'

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

describe('what is kept of a schedule', () => {
  it('every day is written as no day', () => {
    expect(scheduleOf({ times: ['08:00'], days: EVERY_DAY, servings: 1 })).toEqual({
      times: ['08:00'],
      days: [],
      servings: 1,
    })
  })

  it('without a time, the servings and the days', () => {
    expect(scheduleOf({ times: [], days: [1, 3, 5], servings: 2 })).toEqual({ times: [], days: [1, 3, 5], servings: 2 })
    expect(scheduleOf({ times: [], days: EVERY_DAY, servings: 2 })).toEqual({ times: [], days: [], servings: 2 })
    expect(scheduleOf({ times: [], days: [1], servings: 1 })).toEqual({ times: [], days: [1], servings: 1 })
  })

  it('nothing, when nothing was chosen', () => {
    expect(scheduleOf({ times: [], days: EVERY_DAY, servings: 1 })).toBeNull()
  })
})
