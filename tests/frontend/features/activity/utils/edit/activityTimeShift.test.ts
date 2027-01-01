import { describe, expect, it } from 'vitest'
import { shiftedSpanOf, shiftsOf, shiftTo } from '@/frontend/features/activity/utils/edit/activityTimeShift'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the time of a part that is put right', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves a minute of a stand, and of a walk what the fastest would have needed', () => {
    const stand = { seconds: 300, metres: 0, kind: 'foot' as const }
    expect(shiftsOf('to', stand)).toEqual({ from: -4, to: 720 })
    expect(shiftsOf('from', stand)).toEqual({ from: -720, to: 4 })
    const hour = { seconds: 1800, metres: 4000 }
    expect(shiftsOf('to', { ...hour, kind: 'foot' }).from, '4 km at 40 km/h take 6 minutes').toBe(-24)
    expect(shiftsOf('to', { ...hour, kind: 'bike' }).from, 'and by bike 3').toBe(-27)
    expect(shiftsOf('to', { ...hour, seconds: 60, kind: 'foot' }).from, 'faster already').toBeCloseTo(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes round the clock at midnight', () => {
    const room = { from: -24, to: 720 }
    expect([shiftTo(600, 615, room), shiftTo(1430, 10, room), shiftTo(5, 1435, room)]).toEqual([15, 20, -10])
    expect(shiftedSpanOf(600, room)).toEqual({ from: 576, to: 1320 })
    expect(shiftedSpanOf(5, room), 'the next day').toEqual({ from: 1421, to: 2165 })
  })
})
