import { describe, expect, it } from 'vitest'
import { inkFor, mixed } from '@/frontend/utils/map/mapColour'
import { fine } from '../../../plugins/builders/fine'
import { darkInk } from '../../../plugins/builders/mapInks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the colours of the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay six figures when they are mixed, and stand out from the ground as much as somebody chose', () => {
    expect(mixed('#ffffff', '#000000', 0.5)).toBe('#808080')
    expect(mixed('#0a0000', '#000000', 1), 'nearly black').toBe('#0a0000')
    const road = (roadContrast: number, colour = '#62605e'): string => inkFor(darkInk(), fine({ roadContrast }))(colour)
    expect(road(100)).toBe('#62605e')
    expect(road(0), 'the ground itself').toBe('#2b2a28')
    expect(road(200, '#ffffff'), 'nothing is whiter than white').toBe('#ffffff')
  })
})
