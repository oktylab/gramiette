import { describe, expect } from 'vitest'
import { idAt, pulledStrip, pxAt, stripOf } from '@/frontend/features/activity/utils/edit/activityStrip'
import { it as base } from '../../../../../plugins/it/editing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('strip', ({ tiles }) => stripOf(tiles(), 300))
  .extend('stop', ({ strip }) => {
    const [, stop] = strip
    if (!stop) throw new Error('the way has a stop')
    return stop
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the tiles of a way side by side', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fill the room, the longer the wider, and go on where there is none for a finger', ({ tiles }) => {
    const [long, short] = stripOf(tiles([], [0, 896, 999]), 300)
    expect((short?.left ?? 0) + (short?.width ?? 0)).toBeCloseTo(300)
    expect(long?.width).toBeGreaterThan(short?.width ?? 0)
    const last = stripOf(tiles(), 150).at(-1)
    expect((last?.left ?? 0) + (last?.width ?? 0)).toBeGreaterThan(200)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follow a finger place by place, and move only the border under it', ({ strip, stop, gone }) => {
    const places = [20, 450, 800, 980]
    expect(places.map((id) => idAt(strip, pxAt(strip, gone.t[id] ?? 0), gone.t))).toEqual(places)
    expect([idAt(strip, -50, gone.t), idAt(strip, 5000, gone.t)], 'beyond both ends').toEqual([0, 999])

    const now = pulledStrip(strip, { tile: stop.tile, side: 'to', id: 670 }, gone.t)
    expect([now[0], ...now.slice(3)]).toEqual([strip[0], ...strip.slice(3)])
    expect(now[1]?.left).toBe(stop.left)
    expect(now[1]?.width, 'he stood longer').toBeGreaterThan(stop.width)
    const [before, after] = [strip, now].map((one) => (one[2]?.left ?? NaN) + (one[2]?.width ?? NaN))
    expect(before, 'the walk ends where it did').toBeCloseTo(after ?? 0)
  })
})
