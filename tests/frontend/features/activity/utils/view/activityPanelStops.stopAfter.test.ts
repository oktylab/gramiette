import { describe, expect, it } from 'vitest'
import { stopAfter } from '@/frontend/features/activity/utils/view/activityPanelStops'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('where the panel goes when a finger lets go of it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    { name: 'slowly, to the nearest', at: 260, speed: 0, stop: 'half' },
    { name: 'slowly and far down, out of the way', at: 420, speed: 100, stop: 'down' },
    { name: 'thrown down, to the next one below', at: 210, speed: 900, stop: 'down' },
    { name: 'thrown down from the top, not past the middle', at: 20, speed: 900, stop: 'half' },
    { name: 'thrown up, to the next one above', at: 440, speed: -900, stop: 'half' },
    { name: 'thrown up in the middle, to the top', at: 190, speed: -900, stop: 'up' },
  ])('$name', ({ at, speed, stop }) => {
    const stops = [
      { stop: 'up', at: 0 },
      { stop: 'half', at: 200 },
      { stop: 'down', at: 450 },
    ] as const
    expect(stopAfter([...stops], at, speed)?.stop).toBe(stop)
  })
})
