import { describe, expect, it } from 'vitest'
import { nextSet } from '@/rules/activity/nextSet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('nextSet, what the next set is filled in with', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['the same set of the last time', 1, 2, { kg: 62, times: 7 }],
    ['the one just done, after more sets than the last time', 3, 2, { kg: 72, times: 5 }],
    ['the one just done, the first time', 1, 0, { kg: 70, times: 5 }],
    ['the first set of the last time, before any is done', 0, 2, { kg: 60, times: 7 }],
    ['20 kg and 8 times, when it was never done', 0, 0, { kg: 20, times: 8 }],
  ])('is %s', (_, done, before, set) => {
    // 70, 71, 72 kg today and 60, 62 kg the last time
    const today = [70, 71, 72].map((kg) => ({ kg, times: 5 }))
    const lastTime = [60, 62].map((kg) => ({ kg, times: 7 }))
    expect(nextSet(today.slice(0, done), lastTime.slice(0, before))).toEqual(set)
  })
})
