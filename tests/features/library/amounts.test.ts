import { describe, expect, it } from 'vitest'
import { nutrientsOf } from '@/features/library/nutrientsOf'
import { scaleAmount } from '@/features/library/scaleAmount'
import { snapshotOf } from '../../builders/recipes'

describe('an amount for more or fewer portions', () => {
  it('is rounded like a cook would', () => {
    expect(scaleAmount(300, 'g', 1 / 3)).toBe(100)
    expect(scaleAmount(12, 'g', 0.5)).toBe(6)
    expect(scaleAmount(5, 'g', 0.25)).toBe(1.3)
    expect(scaleAmount(1, 'serving:egg', 1 / 3)).toBe(0.33)
    expect(scaleAmount(0.1, 'tsp', 0.1)).toBe(0.05)
  })

  it('has no numbers when there is no amount or no such unit', () => {
    const basis = snapshotOf('Food', 200)
    expect(nutrientsOf(basis, 50, 'g')).toEqual({ energy: 100 })
    expect(nutrientsOf(basis, null, 'g')).toBeUndefined()
    expect(nutrientsOf(basis, 1, 'serving:gone')).toBeUndefined()
  })
})
