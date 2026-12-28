import { describe, expect, it } from 'vitest'
import { ceilingFor } from '@/rules/nutrients/ceiling'

// typed from EFSA's upper levels of 2025 and Health Canada's DRI tables
describe('ceilings', () => {
  const man = { sex: 'male', age: 30 } as const
  it.each([
    ['vitamin_b6', 12, 'total'],
    ['selenium', 255, 'total'],
    ['zinc', 25, 'total'],
    ['vitamin_d', 100, 'total'],
    ['calcium', 2500, 'total'],
    ['magnesium', 250, 'supplements'],
    ['vitamin_b9', 1000, 'folic_acid'],
    ['vitamin_a', 3000, 'retinol'],
    ['sodium', 2000, 'total'],
  ] as const)('EFSA: %s at most %d, counting %s', (code, perDay, scope) => {
    expect(ceilingFor(code, man)).toMatchObject({ perDay, scope, atOnce: null })
  })
  it('US and Canada: only supplements count for magnesium, niacin and vitamin E', () => {
    expect(ceilingFor('magnesium', man, 'dri')).toMatchObject({ perDay: 350, scope: 'supplements' })
    expect(ceilingFor('vitamin_b3', man, 'dri')).toMatchObject({ perDay: 35, scope: 'supplements' })
    expect(ceilingFor('vitamin_e', man, 'dri')).toMatchObject({ perDay: 1000, scope: 'supplements' })
    expect(ceilingFor('sodium', man, 'dri')).toMatchObject({ perDay: 2300 })
  })
  it('EFSA niacin depends on the form, and has no limit in pregnancy', () => {
    expect(ceilingFor('vitamin_b3', man)).toBeNull()
    expect(ceilingFor('vitamin_b3', man, 'efsa', 'nicotinamide')?.perDay).toBe(900)
    expect(ceilingFor('vitamin_b3', man, 'efsa', 'nicotinic_acid')?.perDay).toBe(10)
    expect(
      ceilingFor('vitamin_b3', { sex: 'female', age: 30, lifeStage: 'pregnant1' }, 'efsa', 'nicotinamide'),
    ).toBeNull()
  })
  it('null where nobody set one', () => {
    expect(ceilingFor('vitamin_c', man)).toBeNull()
    expect(ceilingFor('vitamin_c', man, 'dri')?.perDay).toBe(2000)
    expect(ceilingFor('creatine', man)).toBeNull()
  })
  it('caffeine: 400 mg, 200 mg when expecting, 3 mg per kg before 18, from either table', () => {
    for (const system of ['efsa', 'dri'] as const) {
      expect(ceilingFor('caffeine', man, system)).toEqual({ perDay: 400, atOnce: 200, scope: 'total', kind: 'limit' })
      expect(ceilingFor('caffeine', { sex: 'female', age: 30, lifeStage: 'pregnant1' }, system)?.perDay).toBe(200)
      expect(ceilingFor('caffeine', { sex: 'female', age: 30, lifeStage: 'lactating2' }, system)?.perDay).toBe(200)
      expect(ceilingFor('caffeine', { sex: 'male', age: 15, weightKg: 50 }, system)).toMatchObject({
        perDay: 150,
        atOnce: null,
      })
    }
    // no weight: EFSA's reference weight of 60.3 kg for 15 to 17
    expect(ceilingFor('caffeine', { sex: 'male', age: 15 })?.perDay).toBe(181)
    // both limits hold for a pregnant 16 year old
    expect(ceilingFor('caffeine', { sex: 'female', age: 16, weightKg: 50, lifeStage: 'pregnant1' })?.perDay).toBe(150)
    expect(ceilingFor('caffeine', { sex: 'female', age: 16, weightKg: 80, lifeStage: 'pregnant1' })?.perDay).toBe(200)
  })
})
