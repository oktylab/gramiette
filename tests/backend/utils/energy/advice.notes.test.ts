import { describe, expect } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { believableBurn } from '@/backend/utils/energy/believable'
import type { ModelResult } from '@/backend/utils/energy/model'
import type { Advice } from '@/shared/schemas/energy/energy'
import type { Situation } from '@/backend/utils/energy/advice'
import { MEASURED_MAN } from '../../../plugins/builders/bodies'
import { it } from '../../../plugins/it/advice'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('advise, the notes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a deficit over 500 kcal, only for people who train', ({ ask }) => {
    expect(ask({}, 2090, { body: { ...MEASURED_MAN, trainingDays: 3 } }).notes).toContain('bigDeficit')
    expect(ask({}, 2110, { body: { ...MEASURED_MAN, trainingDays: 3 } }).notes).not.toContain('bigDeficit')
    expect(ask({}, 2090).notes).not.toContain('bigDeficit')
    expect(
      ask({}, 2090, { body: { ...MEASURED_MAN, trainingDays: 3 }, cfg: { ...energyConfig(), deficitNote: 0 } }).notes,
    ).not.toContain('bigDeficit')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a log that misses food: 28 days, a settled estimate, and a burn this body cannot have', ({ ask }) => {
    const body = { ...MEASURED_MAN, heightCm: 178 }
    expect(believableBurn(body)).toMatchObject({ usual: 3009, low: 1879 })
    const points = (n: number): ModelResult['points'] =>
      Array.from({ length: n }, () => ({
        date: '',
        scaleKg: 80,
        tissueKg: 80,
        tissueSd: 0.3,
        trendKg: 80,
        trendSd: 0.3,
        waterKg: 0,
        burn: 1800,
        burnSd: 100,
      }))
    const notes = (m: Partial<ModelResult>, more: Partial<Situation> = {}): Advice['notes'] =>
      ask({ burn: 1800, maintenance: 1800, points: points(28), ...m }, 1700, { body, ...more }).notes
    expect(notes({})).toContain('logShort')
    expect(notes({ burn: 1900 })).not.toContain('logShort')
    expect(notes({ points: points(27) })).not.toContain('logShort')
    expect(notes({ burnSd: 210 })).not.toContain('logShort')
    expect(notes({}, { body: { ...body, age: 17 } })).not.toContain('logShort')
  })
})
