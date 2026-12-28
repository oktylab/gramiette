import { describe, expect, it } from 'vitest'
import { isThrownAway, shadeAt } from '@/components/ui/sheetSwipe'

const TALL = 700
const SHORT = 300

describe('a sheet that is let go', () => {
  it.each([
    ['rests where it was', 0, 0, TALL, false],
    ['far down, at rest', 241, 0, TALL, true],
    ['not far enough', 240, 0, TALL, false],
    ['half of a short one', 151, 0, SHORT, true],
    ['less than half of a short one', 150, 0, SHORT, false],
    ['a flick from near the top', 10, 701, TALL, true],
    ['a push that is no flick', 10, 700, TALL, false],
    ['far down, on its way back up', 400, -100, TALL, false],
    ['far down, hardly moving up', 400, -99, TALL, true],
  ])('%s', (_, at, speed, height, isGone) => {
    expect(isThrownAway(at, speed, height)).toBe(isGone)
  })

  it('lets the page behind get lighter on its way', () => {
    expect(shadeAt(0, TALL)).toBe(1)
    expect(shadeAt(350, TALL)).toBe(0.5)
    expect(shadeAt(708, TALL)).toBe(0)
    expect(shadeAt(200, 0)).toBe(0.5)
  })
})
