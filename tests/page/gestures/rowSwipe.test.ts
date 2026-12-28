import { describe, expect, it } from 'vitest'
import { armedFor, axisOf, BAND, commitFor, inEdgeZone, shapeOffset } from '@/page/gestures/rowSwipe'

const WIDTH = 350

describe('a row', () => {
  it('waits for a clear direction, and leaves a scroll alone', () => {
    expect(axisOf(5, 3)).toBeNull()
    expect(axisOf(20, 6)).toBe('x')
    expect(axisOf(20, 18)).toBe('y')
    expect(axisOf(2, 30)).toBe('y')
  })

  it('goes with the finger, then resists, and never leaves its own width', () => {
    expect(shapeOffset(-100, WIDTH)).toBe(-100)
    expect(shapeOffset(-300, WIDTH)).toBeGreaterThan(-300)
    expect(shapeOffset(-300, WIDTH)).toBeLessThan(-0.6 * WIDTH)
    expect(Math.abs(shapeOffset(5000, WIDTH))).toBeLessThanOrEqual(WIDTH)
    expect(shapeOffset(0, WIDTH)).toBe(0)
  })

  it('barely gives toward a side without an action, and does nothing there', () => {
    const only = { delete: true, copy: false }
    expect(shapeOffset(300, WIDTH, only)).toBe(BAND)
    expect(armedFor(WIDTH, WIDTH, only)).toBeNull()
    expect(commitFor(WIDTH, WIDTH, 5000, only)).toBe('close')
    expect(commitFor(-WIDTH, WIDTH, -5000, { delete: false, copy: true })).toBe('close')
  })

  it.each([
    ['a nudge', -20, 0, 'close'],
    ['a short swipe', -60, 0, 'open'],
    ['a long one', -0.6 * WIDTH, 0, 'delete'],
    ['a flick from half way', -0.45 * WIDTH, -900, 'delete'],
    ['a flick that starts too short', -60, -900, 'open'],
    ['a flick back', -100, 900, 'close'],
    ['the other side, long', 0.4 * WIDTH, 0, 'copy'],
    ['the other side, flicked', 0.3 * WIDTH, 900, 'copy'],
    ['the other side, short', 60, 0, 'open'],
    ['no way at all', 0, 3000, 'close'],
  ])('%s ends in: %s px at %s px a second, %s', (_, at, speed, what) => {
    expect(commitFor(at, WIDTH, speed)).toBe(what)
  })

  it('says it will act exactly when letting go acts', () => {
    for (let at = -WIDTH; at <= WIDTH; at += 5) {
      expect(armedFor(at, WIDTH) !== null).toBe(['delete', 'copy'].includes(commitFor(at, WIDTH)))
    }
  })

  it("leaves the screen's edges to the phone", () => {
    expect(inEdgeZone(10, 390)).toBe(true)
    expect(inEdgeZone(380, 390)).toBe(true)
    expect(inEdgeZone(195, 390)).toBe(false)
  })
})
