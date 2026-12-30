import { describe, expect, it } from 'vitest'
import { Clearings } from '@/features/activity/map/fog/Clearings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the clearings in the fog', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are open from the start over what is on the phone', () => {
    const clearings = new Clearings()
    clearings.show({ whole: [{ id: 'home', x: 10, y: 20, across: 4 }], begun: [] }, false, 0)
    expect(clearings.at(0)).toEqual([{ id: 'home', x: 10, y: 20, across: 4, open: 1 }])
    expect(clearings.isMoving(0)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('open a little around a place that was chosen, and all the way once it is there', () => {
    const clearings = new Clearings()
    const block = { id: 'home', x: 10, y: 20, across: 4 }
    clearings.show({ whole: [], begun: [block] }, true, 0)
    expect(clearings.at(600)).toEqual([{ ...block, open: 0.9 }])
    clearings.show({ whole: [block], begun: [] }, true, 1000)
    expect(clearings.at(1750)[0]?.open).toBeCloseTo(0.95)
    expect(clearings.isMoving(1750)).toBe(true)
    expect(clearings.at(2500)).toEqual([{ ...block, open: 1 }])
    expect(clearings.isMoving(2500)).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('open again from where they are when a removal is taken back', () => {
    const clearings = new Clearings()
    const block = { id: 'home', x: 10, y: 20, across: 4 }
    clearings.show({ whole: [block], begun: [] }, false, 0)
    clearings.show({ whole: [], begun: [] }, true, 0)
    expect(clearings.at(750)[0]?.open).toBeCloseTo(0.5)
    clearings.show({ whole: [block], begun: [] }, true, 750)
    expect(clearings.at(750)[0]?.open).toBeCloseTo(0.5)
    expect(clearings.at(2250)[0]?.open).toBe(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are forgotten once the fog has closed over them', () => {
    const clearings = new Clearings()
    clearings.show({ whole: [{ id: 'home', x: 10, y: 20, across: 4 }], begun: [] }, false, 0)
    clearings.show({ whole: [], begun: [] }, true, 0)
    expect(clearings.at(1500)).toEqual([])
  })
})
