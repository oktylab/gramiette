import { describe, expect, it } from 'vitest'
import { setupTiltDown, setupTiltUp } from '@/frontend/features/setup/utils/setupTiltUp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Held = [beta: number, gamma: number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('which side of a tipped phone goes down', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[way: string, level: Held, now: Held, screen: number, right: number, lower: number]>([
    ['its right side, flat on a table', [0, 0], [0, 10], 0, 10, 0],
    ['its lower side, flat on a table', [0, 0], [10, 0], 0, 0, 10],
    ['its lower side, in the hand, where a nod counts seven tenths', [45, 0], [55, 0], 0, 0, 7],
    ['its left side, in the hand', [45, 0], [44.1, -14], 0, -10, 0],
    ['its lower side, past upright, where a nod counts six tenths', [85, 0], [95, 0], 0, 0, 6],
    ['the upper side of the picture, on its side, where gamma jumps from 90 to -90', [0, 85], [180, -85], 90, 0, -6],
    ['the right side of the picture, turned to its side', [0, 0], [10, 0], 90, 10, 0],
  ])('%s', ([, level, now, screen, right, lower]) => {
    const { x, y } = setupTiltDown(setupTiltUp(...level), setupTiltUp(...now), screen)
    expect.soft(x).toBeCloseTo(right, 0)
    expect.soft(y).toBeCloseTo(lower, 0)
  })
})
