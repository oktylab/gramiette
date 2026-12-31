import { describe, expect, it } from 'vitest'
import { unitOf } from '@/frontend/features/you/utils/plan/youTargetField'
import { formatOf } from '../../../../../plugins/builders/formats'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('unitOf, the field of a target', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the units of the person', () => {
    const imperial = formatOf({ energyUnit: 'kj', unitSystem: 'imperial' })
    expect(unitOf('energy', formatOf()).unit).toBe('kcal')
    expect(unitOf('energy', imperial).unit).toBe('kJ')
    expect(unitOf('water', imperial).unit).toBe('fl oz')
    expect(unitOf('sodium', imperial).unit).toBe('mg')
    expect(unitOf('protein', imperial).unit).toBe('g')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what was typed when it is stored and shown again', () => {
    const imperial = formatOf({ energyUnit: 'kj', unitSystem: 'imperial' })
    for (const fmt of [formatOf(), imperial]) {
      const energy = unitOf('energy', fmt)
      expect(energy.shown(energy.stored(8400))).toBe(8400)
      const water = unitOf('water', fmt)
      expect(water.shown(water.stored(80))).toBeCloseTo(80, 0)
    }
  })
})
