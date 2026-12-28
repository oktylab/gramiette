import { describe, expect, it } from 'vitest'
import { WEIGHT_KG } from '@/config/body'
import { readingsToKeep } from '@/rules/body/readingsToKeep'

const NONE_DELETED = { dayStartHour: 0, healthSkip: [] }

describe('readingsToKeep', () => {
  it('rounds to two decimals and says where it is from', () => {
    const readings = [{ at: '2026-11-02T07:00:12', value: 80.126, app: 'Scale' }]
    expect(readingsToKeep(readings, 'weight', WEIGHT_KG, NONE_DELETED)).toEqual([
      { date: '2026-11-02', value: 80.13, source: 'health', sourceApp: 'Scale' },
    ])
  })

  it('keeps 20 and 400 kg, and nothing beyond', () => {
    const readings = [19.99, 20, 400, 400.01].map((value, i) => ({
      at: `2026-11-0${i + 1}T07:00`,
      value,
      app: 'Scale',
    }))
    expect(readingsToKeep(readings, 'weight', WEIGHT_KG, NONE_DELETED).map(({ value }) => value)).toEqual([20, 400])
  })

  it('looks for a believable reading before it decides which was the first of the morning', () => {
    const readings = [
      { at: '2026-11-02T07:00', value: 3, app: 'Scale' },
      { at: '2026-11-02T07:05', value: 80, app: 'Scale' },
    ]
    expect(readingsToKeep(readings, 'weight', WEIGHT_KG, NONE_DELETED)).toEqual([
      { date: '2026-11-02', value: 80, source: 'health', sourceApp: 'Scale' },
    ])
  })

  it('leaves out the days whose reading the person deleted, of this kind only', () => {
    const readings = [
      { at: '2026-11-02T07:00', value: 80, app: 'Scale' },
      { at: '2026-11-03T07:00', value: 81, app: 'Scale' },
    ]
    const settings = { dayStartHour: 0, healthSkip: ['weight:2026-11-02', 'bodyFat:2026-11-03'] }
    expect(readingsToKeep(readings, 'weight', WEIGHT_KG, settings)).toEqual([
      { date: '2026-11-03', value: 81, source: 'health', sourceApp: 'Scale' },
    ])
  })
})
