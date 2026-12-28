import { describe, expect, it } from 'vitest'
import { mealShare } from '@/rules/meals/mealShare'

const BREAKFAST = { id: 'breakfast', name: 'Petit-déjeuner' }
const LUNCH = { id: 'a', name: 'Déjeuner' }
const DINNER = { id: 'b', name: 'Dîner' }
const SNACKS = { id: 'snacks', name: 'Snacks' }
const DAY = [BREAKFAST, LUNCH, DINNER, SNACKS, { id: 'c', name: 'Collation du soir' }]

describe('mealShare', () => {
  it('knows the main meals by their id or their name, in both languages', () => {
    expect(mealShare(BREAKFAST, DAY)).toBe(0.25)
    expect(mealShare(LUNCH, DAY)).toBe(0.3)
    expect(mealShare(DINNER, DAY)).toBe(0.3)
    expect(mealShare({ id: 'x', name: 'Supper' }, DAY)).toBe(0.3)
  })

  it('shares what the main meals leave between the others', () => {
    // 1 - 0.25 - 0.3 - 0.3 = 0.15, for two
    expect(mealShare(SNACKS, DAY)).toBeCloseTo(0.075)
    expect(mealShare(SNACKS, [SNACKS])).toBe(1)
  })

  it('gives none less than a twentieth', () => {
    const snacks = ['one', 'two', 'three', 'four'].map((id) => ({ id, name: id }))
    expect(mealShare(SNACKS, [...DAY, ...snacks])).toBe(0.05)
  })
})
