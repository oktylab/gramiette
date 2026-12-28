import { describe, expect, it } from 'vitest'
import { springPath, SPRINGS } from '@/page/gestures/spring'

const FRAME_MS = 1000 / 60

describe('a spring', () => {
  it.each(Object.entries(SPRINGS))('that is %s arrives without passing the end by more than a pixel or two', (_, k) => {
    const path = springPath(600, 0, 0, k)
    expect([path.at(0), path.at(-1)]).toEqual([600, 0])
    expect(Math.min(...path)).toBeGreaterThan(-2)
    expect((path.length - 1) * FRAME_MS).toBeLessThan(600)
  })

  it('is quicker the stiffer it is', () => {
    const frames = (stiffness: number): number => springPath(600, 0, 0, stiffness).length
    expect(frames(SPRINGS.fast)).toBeLessThan(frames(SPRINGS.normal))
    expect(frames(SPRINGS.normal)).toBeLessThan(frames(SPRINGS.slow))
  })

  it.each([-900, 0, 900, 2400])('takes over the speed of a finger at %s px a second', (speed) => {
    const [first = 0, second = 0] = springPath(200, 200.0001, speed, SPRINGS.normal)
    expect((second - first) / (FRAME_MS / 1000)).toBeGreaterThanOrEqual(Math.min(speed * 0.55, speed) - 1)
    expect(Math.sign(Math.round(second - first))).toBe(Math.sign(speed))
  })

  it('that is already there ends at once', () => {
    expect(springPath(0, 0, 0, SPRINGS.normal)).toEqual([0, 0])
  })
})
