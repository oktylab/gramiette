import { describe, expect, it } from 'vitest'
import { ringDay } from '@/rules/analytics/ringDay'

const MONDAY = '2026-10-05'

type Entry = Parameters<typeof ringDay>[1][number]

const meal = (nutrients: Entry['nutrients']): Entry => ({
  name: 'Rice',
  mealSlot: 'lunch',
  nutrients,
  flags: {},
  amount: 1,
  unit: 'serving',
  equivalentQuantity: null,
  equivalentUnit: null,
})

describe('the rings of a day', () => {
  it('of an empty day hold nothing', () => {
    expect(ringDay(MONDAY, [], null)).toEqual({ date: MONDAY, logged: false, values: {}, targets: {}, partial: [] })
  })

  it('add up the food, and say what some of it does not state', () => {
    const targets = { energy: 2000, water: 2500, sugars: 50 }
    const day = ringDay(MONDAY, [meal({ energy: 700, protein: 30 }), meal({ energy: 100 })], targets)
    expect(day.values).toEqual({ energy: 800, protein: 30 })
    expect(day.partial).toEqual(['protein'])
    expect(day.targets).toEqual({ energy: 2000, water: 2500 })
  })
})
