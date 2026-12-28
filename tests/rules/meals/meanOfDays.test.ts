import { expect, it } from 'vitest'
import { meanOfDays } from '@/rules/meals/meanOfDays'

it('divides by all days, also by those that do not state the nutrient', () => {
  const days = [
    { energy: 1810, iron: 8.4 },
    { energy: 1955, fibre: 31.1 },
    { energy: 2200, iron: 7.2, fibre: 20.3 },
  ]
  // 5965 / 3 = 1988.3, 15.6 / 3 = 5.2, 51.4 / 3 = 17.13
  expect(meanOfDays(days)).toEqual({ energy: 1988, iron: 5.2, fibre: 17.1 })
})

it('has no mean of no days', () => {
  expect(meanOfDays([])).toEqual({})
})
