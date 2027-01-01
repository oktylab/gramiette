import { describe, expect } from 'vitest'
import type { Correction } from '@/shared/schemas/activity/activityTrack'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { bendableOf, drawnLineOf, putDots, shapedBy } from '@/frontend/features/activity/utils/edit/activityShape'
import { momentsOf } from '@/shared/calculations/activity/engine/moments'
import { it as base } from '../../../../../plugins/it/editing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('wayWith', ({ gone, readWay }) => (corrections: Correction[] = []): ActivitySavedWay => ({
    ...readWay(gone, corrections),
    kind: 'foot',
    recordedAt: 0,
    moments: momentsOf(gone, corrections),
    fixes: gone,
    raw: [],
  }))
  .extend('dot', {
    ...{ id: 50, x: 50, y: 0, isNew: false },
    before: { id: 40, x: 40, y: 0 },
    after: { id: 70, x: 70, y: 0 },
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the line of a part under a finger', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be bent where somebody walked or it was guessed, but no stop and no pause', ({ wayWith, tiles }) => {
    const parts = tiles()
    const can = parts.map((tile) => bendableOf(wayWith(), parts, tile, []))
    expect(can.map((one) => !!one)).toEqual([true, false, true, false, true, true])
    expect([can[0]?.isStart, can[0]?.isEnd, can[2]?.isEnd, can[5]?.isGuess]).toEqual([true, false, true, true])

    const put = { at: 100, lat: 0.001, lon: 0.002 }
    const said = [
      { from: 0, to: 99, is: 'break', sure: true },
      { from: 100, to: 199, is: 'straight', put, sure: true },
    ] as const satisfies Correction[]
    const walk = tiles([...said])[1]
    const [begin] = walk ? drawnLineOf(wayWith([...said]), walk) : []
    expect(begin, 'it begins where somebody put it').toMatchObject({ id: 100, place: { lat: 0.001, lon: 0.002 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes where a dot is moved, and straight on where one is taken away', ({ gone, dot }) => {
    expect(shapedBy({ did: 'added', dot }, { made: [9], put: [] })).toEqual({ said: null, made: [9, 50] })
    expect(shapedBy({ did: 'removed', dot }, { made: [9, 50], put: [] })).toEqual({ said: null, made: [9] })

    const to = { lat: 0.0005, lon: 0.0005 }
    const moved = shapedBy({ did: 'moved', dot, to }, { made: [50], put: [] })
    const bent = { from: 41, to: 69, is: 'straight', put: { at: 50, ...to }, sure: true } as const
    expect(moved).toEqual({ said: bent, made: [] })
    const straight = { from: 41, to: 69, is: 'straight', sure: true } as const
    expect(shapedBy({ did: 'removed', dot }, { made: [], put: [50] }).said).toEqual(straight)
    expect(putDots(gone, [bent])).toEqual([50])
    expect(putDots(gone, [bent, straight]), 'what was said later lies over it').toEqual([])
    expect(putDots(gone, [{ from: 300, to: 599, is: 'stop', sure: true }]), 'a stop has none').toEqual([])
  })
})
