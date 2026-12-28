import { describe, expect, it } from 'vitest'
import { unitOf } from '@/features/you/targets/targetFields'
import { makeFormat } from '@/page/format/format'

const metric = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
const imperial = makeFormat({ locale: 'en', energyUnit: 'kj', unitSystem: 'imperial' })

describe('the field of a target', () => {
  it('has the units of the person', () => {
    expect(unitOf('energy', metric).unit).toBe('kcal')
    expect(unitOf('energy', imperial).unit).toBe('kJ')
    expect(unitOf('water', imperial).unit).toBe('fl oz')
    expect(unitOf('sodium', imperial).unit).toBe('mg')
    expect(unitOf('protein', imperial).unit).toBe('g')
  })

  it('keeps what was typed when it is stored and shown again', () => {
    for (const fmt of [metric, imperial]) {
      const energy = unitOf('energy', fmt)
      expect(energy.shown(energy.stored(8400))).toBe(8400)
      const water = unitOf('water', fmt)
      expect(water.shown(water.stored(80))).toBeCloseTo(80, 0)
    }
  })
})
