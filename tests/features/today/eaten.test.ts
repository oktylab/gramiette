import { describe, expect, it } from 'vitest'
import { type Eaten, isUnknown } from '@/features/today/eaten'

const eaten = (over: Partial<Eaten>): Eaten => ({ totals: {}, flags: {}, missing: {}, count: 0, ...over })

describe('what was eaten', () => {
  it('is zero on an empty day, and unknown when no food says', () => {
    expect(isUnknown(eaten({}), 'energy')).toBe(false)
    expect(isUnknown(eaten({ totals: { energy: 803 }, count: 2 }), 'energy')).toBe(false)
    expect(isUnknown(eaten({ totals: { protein: 5 }, count: 1 }), 'energy')).toBe(true)
  })
})
