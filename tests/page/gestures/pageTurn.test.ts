import { describe, expect, it } from 'vitest'
import { turnOf } from '@/page/gestures/pageTurn'

const WIDTH = 350

describe('a day', () => {
  it.each([
    ['held still near the start', -40, 0, true, 0],
    ['pulled a third of the way', -0.35 * WIDTH, 0, true, 1],
    ['flicked', -30, -900, true, 1],
    ['flicked the other way', 30, 900, true, -1],
    ['pulled far, then flicked back', -0.6 * WIDTH, 900, true, 0],
    ['toward a day that is not there yet', -0.6 * WIDTH, -900, false, 0],
    ['back from the last day', 0.5 * WIDTH, 0, false, -1],
  ])('%s', (_, x, speed, canNext, to) => {
    expect(turnOf(x, WIDTH, speed, canNext)).toBe(to)
  })
})
