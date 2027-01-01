import { describe, expect, it } from 'vitest'
import { bandPath, barPath, barWidth, linePath } from '@/frontend/utils/charts/chartPaths'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a chart draws', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a line across a day nobody knows, a band over two days at least, and a bar from zero to its value', () => {
    const x = (index: number): number => index * 10
    const y = (value: number): number => value
    expect(linePath([5, null, 7], x, y), 'not down to zero').toBe('M0.0 5.0L20.0 7.0')
    expect(bandPath([1, null, 3], [2, null, 6], x, y)).toBe('M0.0 2.0L20.0 6.0L20.0 3.0L0.0 1.0Z')
    expect(bandPath([1, null], [2, null], x, y), 'one day wide').toBe('')
    expect(barPath(10, 20, 40, 100)).toBe('M10.0 100.0V44.0Q10.0 40.0 14.0 40.0H26.0Q30.0 40.0 30.0 44.0V100.0Z')
    expect(barPath(10, 20, 100, 100), 'nothing was eaten').toBe('')
    const widths = [100, 20, 6, 2, 0.5].map((room) => Number(barWidth(room).toFixed(1)))
    expect(widths, 'with a gap to the next, and never gone').toEqual([24, 13, 4, 1.4, 1])
  })
})
