import { describe, expect, it as base } from 'vitest'
import { companionsOf } from '@/backend/utils/diary/companions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Plate = Parameters<typeof companionsOf>[0]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'dinner',
    () =>
      (day: number, ...foods: string[]): Plate =>
        foods.map((name) => ({
          date: `2026-05-${10 + day}`,
          mealSlot: 'dinner',
          foodId: name,
          name,
          amount: 150,
          unit: 'g',
          nutrients: { energy: 200 },
        })),
  )
  .extend(
    'offeredWith',
    () =>
      (today: Plate, ...past: Plate[]): string[] =>
        (companionsOf(today, past.flat()).dinner ?? []).map(({ name }) => name),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('companionsOf, what usually comes along', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is offered from the third time on, as it was logged last', ({ dinner, offeredWith }) => {
    const twice = [dinner(1, 'rice', 'beans'), dinner(2, 'rice', 'beans')]
    expect(offeredWith(dinner(15, 'rice'), ...twice)).toEqual([])

    const last = dinner(3, 'rice', 'beans').map((entry) => ({ ...entry, amount: 90, nutrients: { energy: 120 } }))
    expect(companionsOf(dinner(15, 'rice'), [...last, ...twice.flat()])).toEqual({
      dinner: [{ foodId: 'beans', name: 'beans', amount: 90, unit: 'g', energy: 120, with: 'rice' }],
    })
    const seconds = last.map((entry) => ({ ...entry, amount: 40 }))
    const { dinner: twiceThatDay } = companionsOf(dinner(15, 'rice'), [...twice.flat(), ...last, ...seconds])
    expect(twiceThatDay, 'the second helping was the last').toMatchObject([{ name: 'beans', amount: 40 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes along at least every second time', ({ dinner, offeredWith }) => {
    const withBeans = [1, 2, 3].map((day) => dinner(day, 'rice', 'beans'))
    const alone = [4, 5, 6, 7].map((day) => dinner(day, 'rice'))
    expect(offeredWith(dinner(15, 'rice'), ...withBeans, ...alone.slice(0, 3))).toEqual(['beans'])
    expect(offeredWith(dinner(15, 'rice'), ...withBeans, ...alone)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is two foods at most, the surest first, and none that is on the plate', ({ dinner, offeredWith }) => {
    const past = [
      dinner(1, 'rice', 'peas', 'beans', 'salsa'),
      dinner(2, 'rice', 'peas', 'beans', 'salsa'),
      dinner(3, 'rice', 'peas', 'beans', 'salsa'),
      dinner(4, 'rice', 'beans', 'salsa'),
      dinner(5, 'rice', 'salsa'),
    ]
    expect(offeredWith(dinner(15, 'rice'), ...past)).toEqual(['salsa', 'beans'])
    expect(offeredWith(dinner(15, 'rice', 'salsa'), ...past)).toEqual(['beans', 'peas'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no matter of drinks', ({ dinner }) => {
    const drunk = (day: number, ...foods: string[]): Plate =>
      dinner(day, ...foods).map((entry) => ({ ...entry, mealSlot: 'drinks' }))
    const past = [1, 2, 3].flatMap((day) => drunk(day, 'cocoa', 'cream'))
    expect(companionsOf(drunk(15, 'cocoa'), past)).toEqual({})
    expect(companionsOf(dinner(15, 'cocoa'), past), 'drunk before, eaten now').toEqual({})
    expect(companionsOf(dinner(15, 'cocoa'), [...past, ...dinner(9, 'cream')]), 'and eaten once').toEqual({})
  })
})
