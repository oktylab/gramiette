import { describe, expect, it } from 'vitest'
import { niceTicks } from '@/components/charts/niceTicks'
import { valueAxis } from '@/components/charts/valueAxis'

describe('the value axis', () => {
  it('names round numbers inside the range', () => {
    expect(niceTicks(0, 2400)).toEqual([0, 1000, 2000])
    expect(niceTicks(77.2, 80.9)).toEqual([78, 80])
  })

  it('starts at zero for bars and stays close to the data for lines', () => {
    expect(valueAxis([1800, 2200], { zero: true }).min).toBe(0)
    expect(valueAxis([78, 80]).min).toBeGreaterThan(77)
  })

  it('does not turn a calm week into a storm', () => {
    const { min, max } = valueAxis([80, 80.1], { least: 2 })
    expect(max - min).toBeGreaterThanOrEqual(2)
  })

  it('needs no more than one value, and none at all', () => {
    expect(valueAxis([70]).max).toBeGreaterThan(70)
    expect(valueAxis([null, undefined]).ticks.length).toBeGreaterThan(0)
    expect(valueAxis([null, undefined]).isBlank).toBe(true)
    expect(valueAxis([0], { zero: true }).isBlank).toBeUndefined()
  })
})
