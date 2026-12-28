import { describe, expect, it } from 'vitest'
import * as nutrients from '@/domain/nutrients'

describe('values from outside', () => {
  it('keep what is a number of a nutrient the app knows', () => {
    const told = { iron: 2.1, vitamin_c: '14.5', trans_fat: 0, taurine: 400 }
    expect(nutrients.cleanNutrients(told)).toEqual({ iron: 2.1, vitamin_c: 14.5, trans_fat: 0 })
  })

  it('lose what is no amount, so that it stays unknown and does not become 0', () => {
    const told = { iron: -0.1, zinc: 'traces', copper: null, iodine: Number.POSITIVE_INFINITY, water: undefined }
    expect(nutrients.cleanNutrients(told)).toEqual({})
  })
})

describe('how much of a food is known', () => {
  it('counts the eight main nutrients, a measured 0 as well', () => {
    expect(nutrients.completeness({ energy: 884, fat: 100, protein: 0, carbohydrate: 0 })).toBe(0.5)
    expect(nutrients.completeness({ energy: 52, sugars: 10, fibre: 2 })).toBe(0.38)
  })

  it('is not raised by the others', () => {
    expect(nutrients.completeness({ iron: 3, vitamin_c: 60, caffeine: 80 })).toBe(0)
  })
})

it('changes every value and keeps the unknown ones out', () => {
  expect(nutrients.mapNutrients({ zinc: 2, iron: 0 }, (value, code) => `${code} ${value * 3}`)).toEqual({
    zinc: 'zinc 6',
    iron: 'iron 0',
  })
})
