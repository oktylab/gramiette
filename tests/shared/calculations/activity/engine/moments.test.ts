import { describe, expect, it } from 'vitest'
import { momentsOf, onClock } from '@/shared/calculations/activity/engine/moments'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the moments of a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those of the phone, until somebody says how long a part took', () => {
    const t = [0, 10, 20, 30, 40]
    expect(momentsOf({ t }, [{ from: 0, to: 2, is: 'stop' }])).toBe(t)
    const minute = { from: 1, to: 3, is: 'took', seconds: 60, moves: 'after' } as const
    expect(momentsOf({ t }, [minute]), 'evenly over the part, and what lies after it moves').toEqual([
      0, 10, 40, 70, 80,
    ])
    expect(momentsOf({ t }, [{ ...minute, moves: 'before' }])).toEqual([-40, -30, 0, 30, 40])
    const twice = [minute, { ...minute, seconds: 40 }]
    expect(momentsOf({ t }, twice), 'the second change counts').toEqual([0, 10, 30, 50, 60])
    const atOnce = { ...minute, from: 0, to: 2, seconds: 10 }
    expect(momentsOf({ t: [5, 5, 5, 6] }, [atOnce]), 'places that all came at once').toEqual([5, 10, 15, 16])
    expect(onClock([0, 5, 15, 20], [0, 10, 20], [0, 30, 40]), 'between two of them').toEqual([0, 15, 35, 40])
  })
})
