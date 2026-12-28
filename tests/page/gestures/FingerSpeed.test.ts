import { describe, expect, it } from 'vitest'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'

const FRAME_MS = 16

describe('the speed of a finger', () => {
  it('is that of its last tenth of a second, not of the whole drag', () => {
    const finger = new FingerSpeed()
    // a second at 50 px a second, then a tenth at 1200
    for (let now = 0; now <= 1000; now += FRAME_MS) finger.add(now * 0.05, now)
    for (let now = 1016; now <= 1120; now += FRAME_MS) finger.add(50 + (now - 1000) * 1.2, now)
    expect(finger.read(1112)).toBeGreaterThan(1000)
  })

  it('is nothing after a rest, or with one point', () => {
    const finger = new FingerSpeed()
    finger.add(0, 0)
    expect(finger.read(10)).toBe(0)
    finger.add(300, 60)
    expect(finger.read(400)).toBe(0)
  })
})
