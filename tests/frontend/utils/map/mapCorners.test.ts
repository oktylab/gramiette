import { describe, expect, it as base } from 'vitest'
import { mapCorners } from '@/frontend/utils/map/mapCorners'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('cornersOf', () => (...streets: { line: string; level?: string }[]) => {
  const all = streets.map(({ line, level = '' }) => ({
    kind: 'minor',
    level,
    dots: line.split(' ').map((dot) => ({ x: parseInt(dot), y: Number(dot.split(',')[1]) })),
  }))
  return mapCorners(all).map(({ dots }) => dots.map(({ x, y }) => `${x},${y}`).join(' '))
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('streets that meet', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('share a corner where they cross or end, in their order, but not under a bridge', ({ cornersOf }) => {
    const [across, down] = [{ line: '0,50 100,50' }, { line: '30,0 30,100' }]
    expect(cornersOf(across, down)).toEqual(['0,50 30,50 100,50', '30,0 30,50 30,100'])
    const bridge = { ...down, level: 'bridge1' }
    expect(cornersOf(across, bridge), 'a bridge goes over it').toEqual([across.line, bridge.line])
    const [joined] = cornersOf(across, { level: 'bridge1', line: '60,51 60,200' })
    expect(joined, 'a bridge that begins on it').toBe('0,50 60,51 100,50')
    const [several] = cornersOf(across, { line: '80,0 80,99' }, { line: '20,0 20,99' })
    expect(several).toBe('0,50 20,50 80,50 100,50')
  })
})
