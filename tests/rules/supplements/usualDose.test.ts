import { describe, expect, it } from 'vitest'
import { GUIDE } from '@/rules/supplements/guideData'
import { type GuidePerson, type UsualDose, usualDose } from '@/rules/supplements/usualDose'
import { limitsOf } from '../../builders/supplements'

const PER_USE = { unit: 'mg', per: 'use' }

const doseOf = (id: string, who: Partial<GuidePerson>): (UsualDose | null)[] =>
  GUIDE.items
    .filter((item) => item.id === id)
    .map((item) => usualDose(item, { age: 30, expecting: false, weightKg: 80, limitsOf, ...who }))

describe('the usual dose', () => {
  it('is worked out for the weight and stops at the limit', () => {
    expect(doseOf('caffeine', { weightKg: 60 })).toEqual([{ min: 120, max: 180, ...PER_USE, perKg: false }])
    expect(doseOf('caffeine', { weightKg: 80 })).toEqual([{ min: 160, max: 200, ...PER_USE, perKg: false }])
  })

  it('stays per kg when no weight is known', () => {
    expect(doseOf('caffeine', { weightKg: null })).toEqual([{ min: 2, max: 3, ...PER_USE, perKg: true }])
  })

  it.each([{ age: 16 }, { expecting: true }])('is not given to someone who has to ask first: %j', (who) => {
    expect(doseOf('creatine', who)).toEqual([null])
  })
})
