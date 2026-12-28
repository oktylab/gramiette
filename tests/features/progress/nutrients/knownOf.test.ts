import { describe, expect, it } from 'vitest'
import { knownOf } from '@/features/progress/nutrients/knownOf'

const item = { coverage: 1, avgSupp: 0, avg: 0, reference: 15 }

describe('how much of a nutrient is known', () => {
  it('is nothing when no food states it and no supplement brings it', () => {
    expect(knownOf({ ...item, coverage: 0 })).toBe('unknown')
  })

  it('is the least it can be when only part of the food states it', () => {
    expect(knownOf({ ...item, coverage: 0.79, avg: 4 })).toBe('atLeast')
    expect(knownOf({ ...item, coverage: 0.8, avg: 4 })).toBe('whole')
    expect(knownOf({ ...item, coverage: 0, avgSupp: 5, avg: 5 })).toBe('atLeast')
  })

  it('is enough once the reference is reached, whatever the rest holds', () => {
    expect(knownOf({ ...item, coverage: 0.2, avg: 15 })).toBe('whole')
    expect(knownOf({ ...item, coverage: 0.2, avg: 14.9 })).toBe('atLeast')
  })

  it('a food that states zero is known', () => {
    expect(knownOf(item)).toBe('whole')
  })
})
