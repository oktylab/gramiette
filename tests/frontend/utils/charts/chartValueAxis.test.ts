import { describe, expect, it } from 'vitest'
import { isNear, valueAxis } from '@/frontend/utils/charts/chartValueAxis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the numbers beside a chart', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are round ones, from zero for bars and close to the values for a line', () => {
    const bars = valueAxis([1800, null, 2400], { zero: true })
    expect(bars).toMatchObject({ min: 0, ticks: [0, 1000, 2000] })
    expect(valueAxis([77.2, 80.9]).ticks).toEqual([78, 80])
    const calm = valueAxis([80, 80.1], { least: 2 })
    expect(calm.max - calm.min, 'a calm week is no storm').toBeCloseTo(2.32)
    expect(valueAxis([70]).ticks, 'one value alone').toEqual([70])
    expect(valueAxis([null, undefined]).isBlank, 'no value has no numbers').toBe(true)
    expect(valueAxis([0], { zero: true }).isBlank, 'and zero is a value').toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave out a goal so far away that it would press the line flat', () => {
    expect([72, 76, 66].map((goal) => isNear(goal, [70, 73], 1.5))).toEqual([true, true, false])
    expect([71.5, 72].map((goal) => isNear(goal, [70, 70.2], 1.5))).toEqual([true, false])
    expect(isNear(60, [], 1.5), 'before the first weight').toBe(true)
  })
})
